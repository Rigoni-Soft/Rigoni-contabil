import { expect, test } from "./fixtures";
import { login } from "./support/criar-cliente";

const ADM = ["funcionario.adm@rigonicontabil.local", "func123"] as const;

const PDF = (conteudo: string) => ({
  name: "contrato-social.pdf",
  mimeType: "application/pdf",
  buffer: Buffer.from(`%PDF-1.4 ${conteudo}`),
});

test.describe("Ficha de abertura: passos Atividade e Documentos", () => {
  test("o ADM escolhe a atividade principal e anexa o contrato social com versão nova", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    await login(page, ...ADM);
    await expect(page).toHaveURL("/administrativo");

    await page.goto("/fichas/nova");
    await expect(page.getByRole("heading", { name: "Ficha de abertura" })).toBeVisible();
    await page
      .getByLabel(/Razão social, 1ª opção/)
      .fill(`Padaria Atividade E2E ${Date.now()} Ltda`);

    await page.getByRole("button", { name: /Atividade/ }).click();
    await expect(page.getByRole("heading", { name: "Atividade", exact: true })).toBeVisible();
    await expect(page).toHaveURL(/\/fichas\/[0-9a-f-]{36}$/);

    await page.getByLabel("Descrição ou CNAE").fill("4721102");
    const resultado = page.getByRole("button", { name: /^Definir como principal/ }).first();
    await expect(resultado).toBeVisible();
    await resultado.click();

    const principal = page.getByRole("heading", { name: "Atividade principal" }).locator("..");
    await expect(principal.getByText("Principal", { exact: true })).toBeVisible();
    await expect(page.getByText("Nenhuma atividade principal escolhida.")).toBeHidden();

    await page.getByLabel("Descrição ou CNAE").fill("zzzzzzzz");
    await expect(page.getByText("Nenhuma atividade encontrada.")).toBeVisible();

    await page.getByRole("button", { name: /Documentos/ }).click();
    await expect(page.getByRole("heading", { name: "Documentos", exact: true })).toBeVisible();

    const anexar = page.getByLabel("Anexar Contrato social");
    await anexar.setInputFiles(PDF("versao um"));
    await expect(page.getByText(/Anexado: contrato-social\.pdf · versão 1/)).toBeVisible();

    await page
      .getByLabel("Anexar nova versão de Contrato social")
      .setInputFiles(PDF("versao dois"));
    await expect(page.getByText(/Anexado: contrato-social\.pdf · versão 2/)).toBeVisible();
    await expect(page.getByText("Versões anteriores")).toBeVisible();

    await page.reload();
    await expect(page.getByText(/Anexado: contrato-social\.pdf · versão 2/)).toBeVisible();
  });
});
