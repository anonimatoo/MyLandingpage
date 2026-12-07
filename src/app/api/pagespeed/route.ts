import { createHash } from "node:crypto";
import { and, eq, lt } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { pageScans, rateBuckets } from "@/db/schema";
import { body, json, limited, sameOrigin } from "@/lib/request";
import { assertPublicDomain, publicUrl } from "@/lib/public-url";
export const maxDuration = 40;
const input = z.object({
  url: z.string().max(500),
  strategy: z.enum(["mobile", "desktop"]),
});
const parseResult = z.object({
  lighthouseResult: z.object({
    categories: z.record(
      z.string(),
      z.object({ score: z.number().nullable() }),
    ),
    audits: z.record(
      z.string(),
      z.object({
        title: z.string(),
        score: z.number().nullable().optional(),
        displayValue: z.string().optional(),
      }),
    ),
  }),
});
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json("Origem inválida.", 403);
  let query: z.infer<typeof input>, target: URL;
  try {
    query = input.parse(await body(req, 2000));
    target = publicUrl(query.url);
  } catch {
    return json(
      "Informe uma URL pública HTTP ou HTTPS, sem credenciais, porta personalizada ou fragmento.",
      400,
    );
  }
  const key = process.env.PAGESPEED_API_KEY;
  const client = db();
  if (!key || !client)
    return json(
      "O Raio-X está temporariamente indisponível. A integração com o Google PageSpeed Insights precisa ser configurada.",
      503,
    );
  try {
    const limit = await limited(req, "scan", 5, 3600_000);
    if (limit === null)
      return json("O Raio-X está temporariamente indisponível.", 503);
    if (limit)
      return json(
        "Limite de análises atingido. Tente novamente mais tarde.",
        429,
      );
  } catch {
    return json("O Raio-X está temporariamente indisponível.", 503);
  }
  const id = createHash("sha256")
    .update(query.strategy + "|" + target.href)
    .digest("hex");
  const leaseId = "pagespeed:" + id;
  const leaseUntil = new Date(Date.now() + 60_000);
  let claimed = false;
  try {
    const readCache = () =>
      client.query.pageScans.findFirst({ where: eq(pageScans.id, id) });
    const cached = await readCache();
    if (cached && cached.expiresAt.getTime() > Date.now())
      return Response.json(cached.result);
    const [lease] = await client
      .insert(rateBuckets)
      .values({ id: leaseId, count: 1, expiresAt: leaseUntil })
      .onConflictDoUpdate({
        target: rateBuckets.id,
        set: { expiresAt: leaseUntil },
        setWhere: lt(rateBuckets.expiresAt, new Date()),
      })
      .returning({ id: rateBuckets.id });
    if (!lease)
      return Response.json(
        {
          message:
            "Uma análise deste endereço já está em andamento. Tente novamente em instantes.",
        },
        { status: 409, headers: { "Retry-After": "10" } },
      );
    claimed = true;
    const refreshed = await readCache();
    if (refreshed && refreshed.expiresAt.getTime() > Date.now())
      return Response.json(refreshed.result);
    const cacheHours = Number(process.env.PAGESPEED_CACHE_HOURS || 6);
    if (!Number.isSafeInteger(cacheHours) || cacheHours < 1 || cacheHours > 168)
      return json(
        "A validade do cache do Raio-X precisa ser configurada.",
        503,
      );
    const rawQuota = process.env.PAGESPEED_DAILY_BUDGET;
    const quota = rawQuota ? Number(rawQuota) : 50;
    if (!Number.isSafeInteger(quota) || quota < 1 || quota > 1000)
      return json("O orçamento diário do Raio-X precisa ser configurado.", 503);
    try {
      await assertPublicDomain(target);
    } catch {
      return json("O domínio está indisponível ou não é público.", 422);
    }
    const exhausted = await limited(
      req,
      "scan-provider",
      quota,
      86_400_000,
      true,
    );
    if (exhausted === null)
      return json("O Raio-X está temporariamente indisponível.", 503);
    if (exhausted)
      return json("O limite diário de novas análises foi atingido.", 429);
    const api = new URL(
      "https://www.googleapis.com/pagespeedonline/v5/runPagespeed",
    );
    for (const [k, v] of Object.entries({
      url: target.href,
      key,
      strategy: query.strategy,
      locale: "pt-BR",
    }))
      api.searchParams.set(k, v);
    for (const category of [
      "performance",
      "accessibility",
      "best-practices",
      "seo",
    ])
      api.searchParams.append("category", category);
    const response = await fetch(api, {
      signal: AbortSignal.timeout(30_000),
      redirect: "error",
      cache: "no-store",
    });
    if (!response.ok)
      return json(
        "O PageSpeed Insights não conseguiu analisar este site. Tente novamente mais tarde.",
        502,
      );
    const { lighthouseResult: r } = parseResult.parse(await response.json());
    const result = {
      scores: Object.fromEntries(
        Object.entries(r.categories).map(([name, item]) => [
          name,
          item.score === null ? null : Math.round(item.score * 100),
        ]),
      ),
      https:
        r.audits["is-on-https"]?.score == null
          ? null
          : r.audits["is-on-https"].score === 1,
      mobile: r.audits.viewport?.score ?? null,
      metrics: [
        "largest-contentful-paint",
        "cumulative-layout-shift",
        "total-blocking-time",
        "first-contentful-paint",
      ].flatMap((name) =>
        r.audits[name]?.displayValue
          ? [
              {
                title: r.audits[name].title,
                value: r.audits[name].displayValue,
              },
            ]
          : [],
      ),
      recommendations: Object.values(r.audits)
        .filter((a) => typeof a.score === "number" && a.score < 0.5)
        .slice(0, 8)
        .map((a) => a.title),
    };
    const values = {
      id,
      result,
      expiresAt: new Date(Date.now() + cacheHours * 3600_000),
    };
    await client
      .insert(pageScans)
      .values(values)
      .onConflictDoUpdate({ target: pageScans.id, set: values });
    return Response.json(result);
  } catch {
    return json("Não foi possível concluir a análise técnica agora.", 502);
  } finally {
    if (claimed)
      await client
        .delete(rateBuckets)
        .where(
          and(
            eq(rateBuckets.id, leaseId),
            eq(rateBuckets.expiresAt, leaseUntil),
          ),
        )
        .catch(() => {
          // A reserva expira mesmo se o banco estiver indisponível.
        });
  }
}
