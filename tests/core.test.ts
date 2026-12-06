import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { defaults, pageSchema, promotionLive, wa } from "../src/lib/content";
import { diagnosis, opportunity } from "../src/lib/calculations";
import { publicUrl, publicAddress } from "../src/lib/public-url";
import { csv, quoteSchema } from "../src/lib/leads";
import { analyticsEvent } from "../src/lib/event-schema";
describe("Regras de conteúdo e ferramentas", () => {
  it("valida configurações iniciais e bloqueia datas invertidas", () => {
    expect(pageSchema.safeParse(defaults).success).toBe(true);
    expect(
      pageSchema.safeParse({
        ...defaults,
        promotion: {
          ...defaults.promotion,
          starts: "2026-12-31T21:00:00-03:00",
          ends: "2026-12-31T20:00:00-03:00",
        },
      }).success,
    ).toBe(false);
  });
  it("aplica o instante exato de início e fim da promoção", () => {
    const p = {
      ...defaults.promotion,
      starts: "2026-12-05T12:00:00-03:00",
      ends: "2026-12-06T12:00:00-03:00",
    };
    expect(promotionLive(p, Date.parse(p.starts) - 1)).toBe(false);
    expect(promotionLive(p, Date.parse(p.starts))).toBe(true);
    expect(promotionLive(p, Date.parse(p.ends))).toBe(false);
    expect(promotionLive({ ...p, active: false }, Date.parse(p.starts))).toBe(
      false,
    );
  });
  it("codifica o texto do WhatsApp uma vez", () => {
    const url = new URL(wa(defaults.whatsapp, "Olá & tchau?"));
    expect(url.origin).toBe("https://wa.me");
    expect(url.searchParams.get("text")).toBe("Olá & tchau?");
  });
  it("calcula pontuação e receitas", () => {
    expect(diagnosis([]).score).toBe(0);
    expect(diagnosis([true, true, true, true]).score).toBe(50);
    expect(diagnosis(Array(8).fill(true)).score).toBe(100);
    expect(opportunity(1000, 4, 20, 300)).toEqual({
      contacts: 40,
      sales: 8,
      monthly: 2400,
      yearly: 28800,
    });
  });
  it("valida orçamento, consentimento e campos ocultos", () => {
    const base = {
      id: randomUUID(),
      name: "Pessoa de Teste",
      phone: "+55 (13) 90000-0000",
      email: "",
      message: "Gostaria de um orçamento.",
      website: "",
      permission: "yes",
    };
    expect(quoteSchema.parse(base).phone).toBe("5513900000000");
    expect(quoteSchema.safeParse({ ...base, website: "foo" }).success).toBe(
      false,
    );
    expect(quoteSchema.safeParse({ ...base, permission: "" }).success).toBe(
      false,
    );
  });
  it("rejeita eventos fora da lista", () =>
    expect(analyticsEvent.safeParse({ type: "unknown" }).success).toBe(false));
  it("valida origens de imagem e links de projeto", () => {
    expect(
      pageSchema.safeParse({
        ...defaults,
        appearance: { ...defaults.appearance, photo: "javascript:void(0)" },
      }).success,
    ).toBe(false);
  });
  it("protege células de CSV que começam com operadores", () =>
    expect(csv([["=1+2", "a;b", 'Uma "frase"']])).toBe(
      '"\'=1+2";"a;b";"Uma ""frase"""',
    ));
});
describe("Validação de escopo para o Raio-X", () => {
  it("aceita domínios públicos HTTP e HTTPS", () =>
    expect(publicUrl("https://example.com/").hostname).toBe("example.com"));
  it.each([
    "http://localhost",
    "ftp://example.com",
    "https://example.com:8090",
    "http://127.0.0.1",
    "http://[::1]",
    "https://nome:senha@example.com",
    "http://host.internal",
  ])("rejeita %s", (url) => expect(() => publicUrl(url)).toThrow());
  it.each([
    "10.1.2.3",
    "192.168.2.3",
    "169.254.169.254",
    "100.64.0.1",
    "::1",
    "::ffff:127.0.0.1",
    "fc00::1",
  ])("rejeita IP reservado %s", (addr) =>
    expect(publicAddress(addr)).toBe(false),
  );
});

it("aceita projeto sem links opcionais e valida URLs malformadas sem lançar exceção", () => {
  const draft = {
    ...defaults,
    projects: [
      {
        name: "Exemplo",
        description: "Somente durante o teste",
        category: "Sites",
        cover: "",
        gallery: [],
        technologies: [],
        features: [],
        demo: "",
        github: "",
        example: true,
        featured: false,
        published: false,
      },
    ],
  };
  expect(pageSchema.safeParse(draft).success).toBe(true);
  expect(
    pageSchema.safeParse({
      ...draft,
      projects: [{ ...draft.projects[0], demo: "https://" }],
    }).success,
  ).toBe(false);
  expect(
    pageSchema.safeParse({
      ...draft,
      projects: [
        { ...draft.projects[0], demo: "https://id:secret@example.org" },
      ],
    }).success,
  ).toBe(false);
});
