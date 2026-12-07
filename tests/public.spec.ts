import { expect, test } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await page.getByRole("button", { name: "Rejeitar" }).click();
});
test("página, promoção, acessibilidade do modal, tema e WhatsApp", async ({
  page,
}) => {
  const hero = page.locator("#inicio");
  await expect(hero.getByRole("heading", { level: 1 })).toHaveText(
    "Sua Landing Page Profissional começa aqui.",
  );
  await expect(hero.locator(".hero-price")).toContainText(/R\$\s*700,00/);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.locator("#oferta")).toContainText(/R\$\s*700,00/);
  const lead = hero.getByRole("link", { name: "Quero minha Landing Page" });
  await expect(lead).toHaveAttribute(
    "href",
    /^https:\/\/wa.me\/5513991052512\?text=/,
  );
  const guide = page
    .locator("#inicio")
    .getByRole("button", { name: "O que é uma Landing Page?" });
  await guide.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(guide).toBeFocused();
  await page.getByRole("button", { name: "Ativar tema escuro" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "Ativar tema claro" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.getByRole("button", { name: "Rejeitar" })).toHaveCount(0);
});
test("menu responsivo e Hero sem cortes em smartphone, tablet e desktop", async ({
  page,
}) => {
  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 850 });
    const price = await page.locator(".hero-price strong").boundingBox();
    expect(price).not.toBeNull();
    expect(price!.x + price!.width).toBeLessThanOrEqual(width);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    if (width === 1280) continue;
    await page.getByRole("button", { name: "Abrir menu" }).click();
    await page
      .getByRole("navigation", { name: "Menu principal" })
      .getByRole("link", { name: "Serviços", exact: true })
      .click();
    await expect(page).toHaveURL(/#servicos$/);
    await expect(
      page.getByRole("button", { name: "Abrir menu" }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  }
});
test("simulador gera prévia responsiva e resumo de contratação", async ({
  page,
}) => {
  await page
    .getByRole("button", { name: "Experimentar uma demonstração" })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Continuar" }).click();
  await dialog.getByLabel("Nome do negócio").fill("Ateliê Teste");
  await dialog.getByLabel("Slogan (opcional)").fill("Um título personalizado");
  await dialog.getByRole("button", { name: "Continuar" }).click();
  await dialog.getByLabel("Tema").selectOption("light");
  await dialog.getByRole("button", { name: "Continuar" }).click();
  await dialog.getByRole("button", { name: "Smartphone" }).click();
  await dialog.getByRole("button", { name: "Gerar demonstração" }).click();
  await expect(dialog.getByText("Um título personalizado")).toBeVisible();
  await expect(
    dialog.getByRole("link", { name: "Quero contratar este modelo" }),
  ).toHaveAttribute("href", /Ateli%C3%AA%20Teste/);
});
test("diagnóstico, cálculo e orçamento", async ({ page }) => {
  const open = async (name: string) => {
    await page
      .locator("#ferramentas article")
      .filter({ has: page.getByRole("heading", { name, exact: true }) })
      .getByRole("button", { name: "Experimentar" })
      .click();
    return page.getByRole("dialog");
  };
  let dialog = await open("Diagnóstico digital");
  const affirmative = dialog.getByRole("radio", { name: "Sim", exact: true });
  await expect(affirmative).toHaveCount(8);
  for (const answer of await affirmative.all()) await answer.check();
  await dialog.getByRole("button", { name: "Ver diagnóstico" }).click();
  await expect(
    dialog.getByText("100/100 · Presença digital avançada"),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "Fechar" }).click();
  dialog = await open("Calculadora de oportunidades");
  await dialog.getByLabel("Visitantes mensais").fill("2000");
  await expect(dialog.locator(".stats").getByText(/4\.800,00/)).toBeVisible();
  await dialog.getByRole("button", { name: "Guardar cenário" }).click();
  await expect(dialog.getByText(/Cenário 1 ·/)).toBeVisible();
  await dialog.getByRole("button", { name: "Fechar" }).click();
  dialog = await open("Simulador de orçamento");
  await dialog.getByRole("button", { name: "Gerar resumo" }).click();
  await expect(
    dialog.getByRole("link", { name: "Enviar resumo pelo WhatsApp" }),
  ).toBeVisible();
  await expect(dialog.locator("pre")).toContainText(/R\$\s*700,00/);
  await dialog.getByRole("button", { name: "Enviar pelo formulário" }).click();
  await expect(dialog.getByLabel("Sobre o projeto")).toHaveValue(
    /R\$\s*700,00/,
  );
});
test("gerador de link exporta QR e cartão exporta imagem", async ({ page }) => {
  await page
    .locator("#ferramentas article")
    .filter({ hasText: "Gerador de links WhatsApp" })
    .getByRole("button")
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("DDD").fill("13");
  await dialog.getByLabel("Número de telefone").fill("991052512");
  await dialog.getByRole("button", { name: "Gerar link" }).click();
  await expect(
    dialog.getByRole("img", { name: "QR Code gerado nesta ferramenta" }),
  ).toBeVisible();
  const qr = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "SVG" }).click();
  expect((await qr).suggestedFilename()).toBe("whatsapp-qr.svg");
  await dialog.getByRole("button", { name: "Fechar" }).click();
  await page
    .locator("#ferramentas article")
    .filter({ hasText: "Cartão digital" })
    .getByRole("button")
    .click();
  await dialog.getByLabel("Nome profissional").fill("Pessoa Teste");
  const card = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Exportar cartão PNG" }).click();
  expect((await card).suggestedFilename()).toBe("cartao-digital.png");
});
test("integrações sem credenciais apresentam estado explícito e o painel é protegido", async ({
  page,
  request,
}) => {
  await page
    .locator("#ferramentas article")
    .filter({ hasText: "CS Raio-X Digital" })
    .getByRole("button")
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Endereço público").fill("https://example.com");
  await dialog.getByRole("button", { name: "Analisar site" }).click();
  await expect(dialog.getByRole("status")).toContainText("indisponível");
  expect((await request.get("/admin/export?type=leads")).status()).toBe(401);
  await page.goto("/admin/preview");
  await expect(page).toHaveURL(/\/admin$/);
  await expect(
    page.getByRole("heading", { name: "CS Control Center" }),
  ).toBeVisible();
});

test("formulário valida e oferece WhatsApp quando a gravação está indisponível", async ({
  page,
}) => {
  const contact = page.locator("#contato");
  await contact.getByLabel("Nome", { exact: true }).fill("Pessoa Teste");
  await contact.getByLabel("WhatsApp", { exact: true }).fill("5513990000000");
  await contact
    .getByLabel("Sobre o projeto")
    .fill("Quero uma página para a minha empresa.");
  await contact.getByRole("checkbox").check();
  await contact.getByRole("button", { name: "Enviar solicitação" }).click();
  await expect(contact.getByRole("status")).toContainText("indisponível");
  await expect(
    contact.getByRole("link", { name: "Conversar no WhatsApp" }),
  ).toHaveAttribute("href", /^https:\/\/wa.me\//);
});

test("axe e navegação por teclado em 320px, tema claro e modal", async ({
  page,
}) => {
  const { default: AxeBuilder } = await import("@axe-core/playwright");
  await page.setViewportSize({ width: 320, height: 770 });
  const menu = page.getByRole("button", { name: "Abrir menu" });
  await menu.click();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  const axe = () =>
    new AxeBuilder({ page }).withTags([
      "wcag2a",
      "wcag2aa",
      "wcag21a",
      "wcag21aa",
    ]);
  expect((await axe().analyze()).violations).toEqual([]);
  await page.getByRole("button", { name: "Ativar tema escuro" }).click();
  expect((await axe().analyze()).violations).toEqual([]);
  await page
    .getByRole("button", { name: "Experimentar uma demonstração" })
    .click();
  await expect(page.getByRole("dialog").getByLabel("Segmento")).toBeVisible();
  expect((await axe().include("dialog").analyze()).violations).toEqual([]);
});

test("contato mantém POST mesmo quando JavaScript está desativado", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto("http://localhost:3100/");
    const form = page.locator("#contato form");
    await expect(form).toHaveAttribute("method", "post");
    await form.getByLabel("Nome", { exact: true }).fill("Pessoa teste local");
    await form.getByLabel("WhatsApp", { exact: true }).fill("5513990000000");
    await form
      .getByLabel("Sobre o projeto")
      .fill("Pedido de teste sem JavaScript.");
    await form.getByRole("checkbox").check();
    const submitted = page.waitForRequest(
      (req) => req.isNavigationRequest() && req.method() === "POST",
    );
    await form.getByRole("button", { name: "Enviar solicitação" }).click();
    expect(new URL((await submitted).url()).search).toBe("");
  } finally {
    await context.close();
  }
});
