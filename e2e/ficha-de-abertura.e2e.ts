import { expect, test } from "./fixtures";
import { login } from "./support/criar-cliente";

const ADM = ["funcionario.adm@rigonicontabil.local", "func123"] as const;

test.describe("Ficha de abertura em rascunho", () => {
  test("o ADM cria, preenche passo a passo, vê a pendência na revisão e envia @smoke", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    await login(page, ...ADM);
    await expect(page).toHaveURL("/administrativo");

    await page.goto("/fichas");
    await expect(page.getByRole("heading", { name: "Formulários", level: 1 })).toBeVisible();

    await page.getByRole("link", { name: "Nova Ficha de abertura" }).click();
    await expect(page).toHaveURL(/\/fichas\/nova$/);
    await expect(page.getByRole("heading", { name: "Ficha de abertura" })).toBeVisible();

    const razaoSocial = `Padaria E2E ${Date.now()} Ltda`;
    await page.getByLabel(/Razão social, 1ª opção/).fill(razaoSocial);
    await page.getByLabel(/Data de início/).fill("2026-12-15");
    await page.getByLabel(/Regime/).selectOption("simples_nacional");

    await page.getByRole("button", { name: /Endereço/ }).click();
    await expect(page.getByRole("heading", { name: "Endereço" })).toBeVisible();
    await expect(page).toHaveURL(/\/fichas\/[0-9a-f-]{36}$/);
    const urlDaFicha = page.url();
    await page.getByLabel("Cidade").fill("Santos");

    await page.reload();
    await expect(page.getByLabel(/Razão social, 1ª opção/)).toHaveValue(razaoSocial);

    await page.getByRole("button", { name: /Valores/ }).click();
    await expect(page.getByText("Informe ao menos um canal de contato")).toBeVisible();
    await page.getByRole("button", { name: "Ir para Contatos" }).click();
    await expect(page.getByRole("heading", { name: "Contatos" })).toBeVisible();

    await page.getByRole("button", { name: /Valores/ }).click();
    await page.getByRole("button", { name: "Enviar" }).click();
    await expect(page.getByText("A Ficha foi enviada.")).toBeVisible();
    await expect(page.getByText("Ficha enviada")).toBeVisible();

    await page.goto("/fichas");
    await expect(page.getByRole("link", { name: new RegExp(razaoSocial) })).toBeVisible();
    await page.goto(urlDaFicha);
    await expect(page.getByRole("button", { name: /Empresa/ })).toBeVisible();
  });
});
