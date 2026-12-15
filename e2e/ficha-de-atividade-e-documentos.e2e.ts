import { expect, test } from "./fixtures";
import { login } from "./support/criar-cliente";

const ADM = ["funcionario.adm@rigonicontabil.local", "func123"] as const;

const PDF = (conteudo: string) => ({
  name: "rg-e-cpf.pdf",
  mimeType: "application/pdf",
  buffer: Buffer.from(`%PDF-1.4 ${conteudo}`),
});

test.describe("Formulário de abertura: passos Atividade e Documentos", () => {
  test("o ADM escolhe a atividade principal e anexa o RG e CPF do sócio, com versão nova, no passo Sócios", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    await login(page, ...ADM);
    await expect(page).toHaveURL("/administrativo");

    await page.goto("/admin/formularios/nova");
    await expect(page.getByRole("heading", { name: "Formulário de abertura" })).toBeVisible();
    await page
      .getByLabel(/Razão social, 1ª opção/)
      .fill(`Padaria Atividade E2E ${Date.now()} Ltda`);

    await page.getByRole("button", { name: /Atividade/ }).click();
    await expect(page.getByRole("heading", { name: "Atividade", exact: true })).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/formularios\/[0-9a-f-]{36}$/);

    await page.getByLabel("Descrição ou CNAE").fill("4721102");
    const resultado = page.getByRole("button", { name: /^Definir como principal/ }).first();
    await expect(resultado).toBeVisible();
    await resultado.click();

    const principal = page.getByRole("heading", { name: "Atividade principal" }).locator("..");
    await expect(principal.getByText("Principal", { exact: true })).toBeVisible();
    await expect(page.getByText("Nenhuma atividade principal escolhida.")).toBeHidden();

    await page.getByLabel("Descrição ou CNAE").fill("zzzzzzzz");
    await expect(page.getByText("Nenhuma atividade encontrada.")).toBeVisible();

    await page.getByRole("button", { name: /Sócios/ }).click();
    await expect(page.getByRole("heading", { name: "Sócios", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Adicionar sócio" }).click();
    await page.getByLabel("Nome", { exact: true }).fill("Carlos Pereira");
    await expect(page.getByRole("heading", { name: "Documentos de Carlos Pereira" })).toBeVisible();

    await page.getByLabel("Anexar RG e CPF").setInputFiles(PDF("versao um"));
    await expect(page.getByText(/Anexado: rg-e-cpf\.pdf · versão 1/)).toBeVisible();

    await page.getByLabel("Anexar nova versão de RG e CPF").setInputFiles(PDF("versao dois"));
    await expect(page.getByText(/Anexado: rg-e-cpf\.pdf · versão 2/)).toBeVisible();
    await expect(page.getByText("Versões anteriores")).toBeVisible();

    await page.reload();
    await page.getByRole("button", { name: /Sócios/ }).click();
    await expect(page.getByText(/Anexado: rg-e-cpf\.pdf · versão 2/)).toBeVisible();

    await page.getByRole("button", { name: /Documentos/ }).click();
    await expect(page.getByRole("heading", { name: "Documentos", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Documentos de Carlos Pereira" })).toBeHidden();
  });
});
