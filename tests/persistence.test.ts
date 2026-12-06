import { PGlite } from "@electric-sql/pglite";
import { neonConfig } from "@neondatabase/serverless";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { POST as event } from "@/app/api/events/route";
import { POST as quote } from "@/app/api/quote/route";
import { POST as scan } from "@/app/api/pagespeed/route";
import { analytics } from "@/lib/reports";
import { defaults } from "@/lib/content";
import { saveContent } from "@/app/admin/actions";
import { neonHttpFixture } from "./fixtures/neon-http.mjs";

vi.mock("node:dns/promises", () => ({
  lookup: async () => [{ address: "93.184.215.14", family: 4 }],
}));
vi.mock("@/auth", () => ({ adminIdentity: async () => "123456" }));
vi.mock("next/cache", () => ({
  unstable_cache: (handler: unknown) => handler,
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));
const pg = new PGlite();
const original = neonConfig.fetchFunction;
beforeAll(async () => {
  await pg.exec(await readFile("drizzle/0000_initial.sql", "utf8"));
  vi.stubEnv(
    "DATABASE_URL",
    "postgresql://testing:testing@fixture.example/testing",
  );
  vi.stubEnv("RATE_LIMIT_SECRET", "isolated-local-integration-key");
  neonConfig.fetchFunction = neonHttpFixture(pg);
});
afterAll(async () => {
  neonConfig.fetchFunction = original;
  vi.unstubAllEnvs();
  await pg.close();
});
const req = (path: string, data: unknown, origin = "https://cs.example") =>
  new Request("https://cs.example" + path, {
    method: "POST",
    headers: { origin, "content-type": "application/json" },
    body: JSON.stringify(data),
  });
it("aplica a migração, deduplica eventos reais e agrega por fuso", async () => {
  const input = {
    id: randomUUID(),
    session: randomUUID(),
    visitor: randomUUID(),
    type: "view",
    element: "pagina",
    page: "/",
    source: "",
    device: "desktop",
    utm: { utm_source: "teste" },
  };
  expect((await event(req("/api/events", input))).status).toBe(204);
  expect((await event(req("/api/events", input))).status).toBe(204);
  expect(
    (await event(req("/api/events", input, "https://outro.example"))).status,
  ).toBe(403);
  expect(
    (await event(req("/api/events", { ...input, type: "estranho" }))).status,
  ).toBe(400);
  expect(
    (
      await pg.query<{ count: number }>(
        "SELECT count(*)::int AS count FROM analytics_events",
      )
    ).rows[0].count,
  ).toBe(1);
  const report = await analytics(7);
  expect(report?.views).toBe(1);
  expect(report?.trend.at(-1)?.views).toBe(1);
  expect(report?.groups).toContainEqual(
    expect.objectContaining({ name: "teste", count: 1 }),
  );
  expect((await analytics(90))?.previous).toBeNull();
});
it("grava orçamento e lead atomicamente e aplica limitação persistente", async () => {
  const info = {
    id: randomUUID(),
    name: "João d'Ávila",
    phone: "5513912345678",
    email: "",
    message: "Quero contratar uma Landing Page.",
    website: "",
    permission: "yes",
  };
  expect(
    (await quote(req("/api/quote", { ...info, permission: "no" }))).status,
  ).toBe(400);
  for (let i = 0; i < 2; i++)
    expect((await quote(req("/api/quote", info))).status).toBe(200);
  expect(
    (
      await quote(
        req("/api/quote", {
          ...info,
          message: "Outro conteúdo com o mesmo ID.",
        }),
      )
    ).status,
  ).toBe(409);
  for (let i = 0; i < 3; i++)
    expect(
      (await quote(req("/api/quote", { ...info, id: randomUUID() }))).status,
    ).toBe(200);
  expect(
    (await quote(req("/api/quote", { ...info, id: randomUUID() }))).status,
  ).toBe(429);
  expect((await quote(req("/api/quote", info))).status).toBe(200);
  const result = await pg.query<{ name: string; message: string }>(
    "SELECT name, message FROM leads JOIN quote_requests USING (id)",
  );
  expect(result.rows).toHaveLength(4);
  expect(result.rows[0].name).toBe(info.name);
});
it("separa rascunho de publicação e rejeita gravação concorrente", async () => {
  expect(await saveContent(defaults, 0, false)).toMatchObject({ revision: 1 });
  const data = { ...defaults, headline: "Título publicado" };
  expect(await saveContent(data, 1, true)).toMatchObject({ revision: 2 });
  expect(await saveContent(defaults, 1, false)).toHaveProperty("error");
  const result = await pg.query<{ headline: string }>(
    "SELECT published->>'headline' AS headline FROM site_content",
  );
  expect(result.rows[0].headline).toBe(data.headline);
  const audit = await pg.query<{ action: string }>(
    "SELECT action FROM audit_logs ORDER BY created_at",
  );
  expect(audit.rows.map((r) => r.action)).toEqual([
    "Rascunho salvo",
    "Publicação",
  ]);
});
it("informa a indisponibilidade externa e rejeita URL fora do escopo", async () => {
  expect(
    (
      await scan(
        req("/api/pagespeed", { url: "http://localhost", strategy: "mobile" }),
      )
    ).status,
  ).toBe(400);
  expect(
    (
      await scan(
        req("/api/pagespeed", {
          url: "https://example.com",
          strategy: "mobile",
        }),
      )
    ).status,
  ).toBe(503);
});

it("consulta o PageSpeed no endpoint previsto, preserva métricas ausentes e usa cache e teto diário", async () => {
  vi.stubEnv("PAGESPEED_API_KEY", "isolated-fixture-key");
  vi.stubEnv("PAGESPEED_DAILY_BUDGET", "1");
  const remote = vi.spyOn(globalThis, "fetch").mockResolvedValue(
    Response.json({
      lighthouseResult: {
        categories: {
          performance: { score: 0.87 },
          accessibility: { score: 0.98 },
          seo: { score: null },
          "best-practices": { score: 0.91 },
        },
        audits: {
          "largest-contentful-paint": {
            title: "LCP",
            score: 0.33,
            displayValue: "3 s",
          },
        },
      },
    }),
  );
  try {
    const payload = { url: "https://example.com/", strategy: "mobile" };
    const concurrent = await Promise.all([
      scan(req("/api/pagespeed", payload)),
      scan(req("/api/pagespeed", payload)),
    ]);
    expect(concurrent.map(({ status }) => status).sort()).toEqual([200, 409]);
    const first = concurrent.find(({ ok }) => ok)!;
    expect(first.status).toBe(200);
    expect(await first.json()).toMatchObject({
      scores: { performance: 87, seo: null },
      https: null,
      mobile: null,
    });
    const upstream = new URL(String(remote.mock.calls[0][0]));
    expect(upstream.hostname).toBe("www.googleapis.com");
    expect(upstream.searchParams.get("url")).toBe(payload.url);
    expect(upstream.searchParams.getAll("category")).toHaveLength(4);
    expect((await scan(req("/api/pagespeed", payload))).status).toBe(200);
    expect(
      (await scan(req("/api/pagespeed", { ...payload, strategy: "desktop" })))
        .status,
    ).toBe(429);
    expect(remote).toHaveBeenCalledTimes(1);
  } finally {
    remote.mockRestore();
    vi.stubEnv("PAGESPEED_API_KEY", "");
    vi.stubEnv("PAGESPEED_DAILY_BUDGET", "");
  }
});
