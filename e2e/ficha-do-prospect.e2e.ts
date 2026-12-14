import { expect, test } from "./fixtures";
import { login } from "./support/criar-cliente";

const ADM = ["funcionario.adm@rigonicontabil.local", "func123"] as const;

test.describe("Link do prospect", () => {
  test("o ADM gera o link e o prospect preenche e envia sem alcançar outra tela @smoke", async ({
    page,
    browser,
  }) => {
    test.setTimeout(240_000);
    const razaoSocial = `Padaria Prospect E2E ${Date.now()} Ltda`;

    await login(page, ...ADM);
    await expect(page).toHaveURL("/administrativo");
    await page.goto("/admin/formularios/nova");
    await page.getByRole("button", { name: "Link de formulário" }).click();
    const copiar = page.getByRole("button", { name: /^Copiar link / });
    const endereco = (await copiar.innerText()).trim();
    expect(endereco).toMatch(/\/ficha\/[\w-]+$/);

    const celular = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const prospect = await celular.newPage();
    const resposta = await prospect.goto(endereco);
    const cabecalhos = resposta!.headers();
    expect(cabecalhos["x-robots-tag"]).toBe("noindex, nofollow");
    expect(cabecalhos["cache-control"]).toMatch(/no-store|no-cache/);
    expect(cabecalhos["referrer-policy"]).toBe("no-referrer");
    expect(cabecalhos["x-frame-options"]).toBe("DENY");
    await expect(prospect.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(prospect.getByRole("textbox")).toHaveCount(0);
    await expect(prospect.getByRole("link")).toHaveCount(0);
    await expect(prospect.getByRole("navigation")).toHaveCount(0);

    await prospect.getByRole("checkbox").check();
    await prospect.getByRole("button", { name: "Concordo e quero preencher" }).click();
    await prospect.getByLabel(/Seu nome/).fill("Joana Prospect");
    await prospect.getByLabel(/Telefone ou e-mail/).fill("joana@example.com");
    await prospect.getByRole("button", { name: "Próximo" }).click();

    await prospect.getByLabel(/Razão social, 1ª opção/).fill(razaoSocial);
    await prospect.getByLabel(/Data de início/).fill("2026-12-15");
    await expect(prospect.getByLabel(/Regime/)).toHaveCount(0);
    await prospect.getByRole("button", { name: "Próximo" }).click();
    await expect(prospect.getByRole("heading", { name: "Endereço" })).toBeVisible();
    await prospect.getByLabel("Cidade").fill("Santos");
    await prospect.getByRole("button", { name: "Próximo" }).click();
    await expect(prospect.getByRole("heading", { name: "Atividade", exact: true })).toBeVisible();

    await prospect.reload();
    await expect(prospect.getByLabel(/Razão social, 1ª opção/)).toHaveValue(razaoSocial);

    for (let passo = 0; passo < 6; passo += 1) {
      await prospect.getByRole("button", { name: "Próximo" }).click();
    }
    await prospect.getByRole("button", { name: "Enviar" }).click();
    await expect(prospect.getByText("Recebido", { exact: true })).toBeVisible();

    await prospect.reload();
    await expect(prospect.getByText("Recebido", { exact: true })).toBeVisible();
    await expect(prospect.getByRole("textbox")).toHaveCount(0);

    await prospect.goto(new URL("/admin/formularios", endereco).href);
    await expect(prospect).toHaveURL(/\/login/);
    await prospect.goto(new URL(`/ficha/${"x".repeat(43)}`, endereco).href);
    await expect(
      prospect.getByRole("heading", { name: "Este link não está mais disponível" }),
    ).toBeVisible();
    await celular.close();
  });

  test("revogar o link pede confirmação", async ({ page }) => {
    await login(page, ...ADM);
    await expect(page).toHaveURL("/administrativo");
    await page.goto("/admin/formularios/nova");
    await page.getByRole("button", { name: "Link de formulário" }).click();

    await page.getByRole("button", { name: "Revogar link", exact: true }).click();
    await page.getByRole("button", { name: "Confirmar: revogar link" }).click();

    await expect(page.getByRole("button", { name: "Link de formulário" })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Copiar link / })).toHaveCount(0);
  });
});
