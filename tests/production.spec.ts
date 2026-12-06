import { expect, test, type BrowserContext } from "@playwright/test";
import { encode } from "next-auth/jwt";

const origin = "http://localhost:3101";
async function signLocal(context: BrowserContext, id = "123456", elapsed = 0) {
  const name = "authjs.session-token";
  await context.addCookies([
    {
      name,
      url: origin,
      httpOnly: true,
      sameSite: "Lax",
      value: await encode({
        secret: "local-test-auth-secret-only-not-a-deployment-key",
        salt: name,
        token: {
          githubId: id,
          sub: id,
          authenticatedAt: Math.floor(Date.now() / 1000) - elapsed,
        },
      }),
    },
  ]);
}
test.describe.configure({ mode: "serial" });
test("navegador grava visualizações e cliques consentidos e deduplica reenvio", async ({
  page,
  request,
  context,
}) => {
  // Mantém o link público verificável sem navegar a um serviço externo.
  await context.route("https://wa.me/**", (route) =>
    route.fulfill({ status: 200, body: "Destino confirmado localmente" }),
  );
  await page.goto("/?utm_source=auditoria");
  const noEvent: unknown[] = [];
  page.on("request", (req) => {
    if (req.url().endsWith("/api/events")) noEvent.push(req);
  });
  await page.getByRole("button", { name: "Rejeitar" }).click();
  await page.getByRole("link", { name: "Conhecer nossos serviços" }).click();
  expect(noEvent).toHaveLength(0);
  await page.getByRole("button", { name: "Preferências de métricas" }).click();
  const view = page.waitForResponse((res) => res.url().endsWith("/api/events"));
  await page.getByRole("button", { name: "Permitir" }).click();
  const savedView = await view;
  expect(savedView.status()).toBe(204);
  const event = savedView.request().postDataJSON();
  expect(event).toMatchObject({
    type: "view",
    utm: { utm_source: "auditoria" },
  });

  const promo = page
    .locator("#oferta")
    .getByRole("link", { name: "Quero garantir minha Landing Page" });
  await expect(promo).toHaveAttribute(
    "href",
    /^https:\/\/wa.me\/5513991052512\?/,
  );
  const popup = page.waitForEvent("popup");
  const click = page.waitForResponse((res) =>
    res.url().endsWith("/api/events"),
  );
  await promo.click();
  await (await popup).close();
  const savedClick = await click;
  expect(savedClick.status()).toBe(204);
  expect(savedClick.request().postDataJSON()).toMatchObject({
    type: "whatsapp",
    element: "promocao",
    session: event.session,
  });
  expect(
    (
      await request.post("/api/events", { headers: { origin }, data: event })
    ).status(),
  ).toBe(204);

  await signLocal(context);
  const analytics = await context.request.get("/admin/export?type=analytics");
  expect(analytics.status()).toBe(200);
  const data = await analytics.text();
  expect(data).toContain('"view";"auditoria";"1"');
  expect(data).toContain('"whatsapp";"promocao";"1"');
  expect(data).not.toContain('"promotion";');
  await page.goto("/admin?tab=analytics");
  await expect(
    page.getByText("Fontes", { exact: false }).first(),
  ).toBeVisible();
});
test("Auth.js protege o painel, rejeita IDs fora da lista e aplica a expiração", async ({
  page,
  context,
}) => {
  expect((await context.request.get("/admin/export?type=leads")).status()).toBe(
    401,
  );
  await signLocal(context, "999999");
  await page.goto("/admin");
  await expect(
    page.getByRole("button", { name: "Entrar com GitHub" }),
  ).toBeVisible();
  expect((await context.request.get("/admin/export?type=leads")).status()).toBe(
    401,
  );
  await signLocal(context, "123456", 9 * 3600);
  expect((await context.request.get("/admin/export?type=leads")).status()).toBe(
    401,
  );
  await signLocal(context);
  await page.goto("/admin?tab=seguranca");
  await expect(
    page.getByText(/Identidade GitHub autorizada · 123456/),
  ).toBeVisible();
  expect((await context.request.get("/admin/export?type=leads")).status()).toBe(
    200,
  );
  await page.getByRole("button", { name: "Sair", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Entrar com GitHub" }),
  ).toBeVisible();
});
test("CMS publica textos, imagens, serviços, projetos, preços e promoção pelo navegador", async ({
  page,
  context,
}) => {
  await signLocal(context);
  const save = async () => {
    await page.getByRole("button", { name: "Salvar rascunho" }).click();
    await expect(page.getByRole("status")).toHaveText("Rascunho salvo.");
  };
  await page.goto("/admin?tab=editor");
  await page
    .getByLabel("Título principal")
    .fill("Conteúdo revisado na auditoria");
  await save();
  await page.goto("/admin?tab=identidade");
  await page.getByLabel("URL ou caminho do logotipo").fill("/images/logo.svg");
  await page
    .getByLabel("URL ou caminho da fotografia")
    .fill("/images/hero.webp");
  await save();
  await page.goto("/admin?tab=servicos");
  await page
    .getByRole("textbox", { name: "Descrição", exact: true })
    .first()
    .fill("Serviço atualizado no painel sem edição de código.");
  await save();
  await page.goto("/admin?tab=portfolio");
  await page.getByRole("button", { name: "Adicionar item" }).click();
  await page.getByLabel("Nome", { exact: true }).fill("Projeto de QA");
  await page.getByLabel("Projeto demonstrativo").check();
  await page.getByLabel("Publicado", { exact: true }).check();
  await save();
  await page.goto("/admin?tab=ferramentas");
  await page.getByRole("button", { name: "Adicionar item" }).click();
  await page.getByLabel("Valor em centavos").fill("12345");
  await save();
  await page.goto("/admin?tab=promocoes");
  await page.getByLabel("Preço em centavos").fill("89000");
  await save();
  await page.goto("/admin/preview");
  await expect(
    page.getByRole("heading", { name: "Conteúdo revisado na auditoria" }),
  ).toBeVisible();
  await expect(
    page.getByText(
      "O envio do formulário está desativado na prévia de rascunho.",
    ),
  ).toBeVisible();
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Conteúdo revisado na auditoria" }),
  ).toHaveCount(0);
  await page.goto("/admin?tab=promocoes");
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Publicar", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Conteúdo publicado.");
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Conteúdo revisado na auditoria" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: /890,00/ })).toBeVisible();
  await expect(
    page.getByText("Serviço atualizado no painel sem edição de código."),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Projeto de QA" }),
  ).toBeVisible();
  await expect(
    page.getByRole("img", { name: "Fotografia profissional", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".brand-icon.custom-logo").first()).toHaveCSS(
    "background-image",
    /\/images\/logo\.svg/,
  );
  await page
    .locator("#ferramentas article")
    .filter({ hasText: "Simulador de orçamento" })
    .getByRole("button")
    .click();
  await expect(page.getByRole("dialog").getByText(/123,45/)).toBeVisible();
});
test("CRM recebe orçamento, registra observação, filtra, exporta e exclui", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Rejeitar" }).click();
  const contact = page.locator("#contato");
  await contact
    .getByLabel("Nome", { exact: true })
    .fill("Contato da auditoria");
  await contact.getByLabel("WhatsApp", { exact: true }).fill("5513900000000");
  await contact
    .getByLabel("Sobre o projeto")
    .fill("Quero um orçamento de auditoria.");
  await contact.getByRole("checkbox").check();
  await contact.getByRole("button", { name: "Enviar solicitação" }).click();
  await expect(contact.getByRole("status")).toHaveText("Solicitação recebida.");
  await signLocal(context);
  await page.goto("/admin?tab=orcamentos");
  await page.getByText(/Contato da auditoria · Novo contato/).click();
  await expect(
    page.getByText("Quero um orçamento de auditoria."),
  ).toBeVisible();
  await page.getByLabel("Observação").fill("Observação persistida.");
  await page.getByRole("button", { name: "Registrar observação" }).click();
  await expect(page).toHaveURL(/tab=orcamentos/);
  await expect(page.getByRole("status")).toHaveText("Alteração registrada.");
  const summary = page.getByText(/Contato da auditoria · Novo contato/);
  await expect(summary).toBeVisible();
  if (
    !(await summary.evaluate(
      (node) => (node.parentElement as HTMLDetailsElement).open,
    ))
  )
    await summary.click();
  await expect(page.getByText(/Observação persistida/)).toBeVisible();
  const csv = await context.request.get("/admin/export?type=quotes&q=Contato");
  expect(await csv.text()).toContain("Contato da auditoria");
  expect(
    await (
      await context.request.get("/admin/export?type=quotes&q=inexistente")
    ).text(),
  ).not.toContain("Contato da auditoria");
  await page.getByRole("checkbox", { name: /Confirmo a exclusão/ }).check();
  await page.getByRole("button", { name: "Excluir contato" }).click();
  await expect(page.getByText("Nenhum contato encontrado.")).toBeVisible();
});
