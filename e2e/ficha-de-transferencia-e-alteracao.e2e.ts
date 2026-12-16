import { expect, test } from "./fixtures";
import { adminLocal } from "./support/admin-local";
import {
  cnpjUnico,
  criarClienteComoAdmin,
  empresaUnica,
  login,
  pdf,
} from "./support/criar-cliente";

const ADM = ["funcionario.adm@rigonicontabil.local", "func123"] as const;
const URL_DA_FICHA = /\/admin\/formularios\/[0-9a-f-]{36}$/;

async function idDoCliente(cnpj: string): Promise<string> {
  const { data, error } = await adminLocal().from("clientes").select("id").eq("cnpj", cnpj);
  if (error || !data?.[0]) throw new Error(`Cliente ${cnpj} não encontrado: ${error?.message}`);
  return data[0].id as string;
}

test.describe("Formulários que não são de abertura e documentos do Cliente", () => {
  test("o ADM abre um formulário de transferência a partir do CNPJ", async ({ page }) => {
    await login(page, ...ADM);
    await expect(page).toHaveURL("/administrativo");
    await page.goto("/admin/formularios/nova-transferencia");
    await page.getByLabel(/^CNPJ/).fill(cnpjUnico());
    await page.getByRole("button", { name: "Abrir formulário" }).click();
    await expect(page).toHaveURL(URL_DA_FICHA);
  });

  test("o ADM abre um formulário de alteração pelo cadastro do Cliente", async ({ page }) => {
    test.setTimeout(180_000);
    const cnpj = await criarClienteComoAdmin(page, empresaUnica("Alteração E2E"));
    const id = await idDoCliente(cnpj);

    await page.context().clearCookies();
    await login(page, ...ADM);
    await expect(page).toHaveURL("/administrativo");
    await page.goto(`/clientes/${id}`);
    await page.getByRole("button", { name: "Abrir formulário de alteração" }).click();
    await expect(page).toHaveURL(URL_DA_FICHA);
  });

  test("o ADM anexa um documento em Outros no cadastro do Cliente", async ({ page }) => {
    test.setTimeout(180_000);
    const cnpj = await criarClienteComoAdmin(page, empresaUnica("Documentos E2E"));
    const id = await idDoCliente(cnpj);
    const rotulo = `Comprovante E2E ${Date.now()}`;

    await page.context().clearCookies();
    await login(page, ...ADM);
    await expect(page).toHaveURL("/administrativo");
    await page.goto(`/clientes/${id}`);
    const documentos = page.getByRole("region", { name: "Documentos", exact: true });
    await documentos.getByLabel("Nome do novo documento").fill(rotulo);
    await documentos.locator("#cliente-documento-outros").setInputFiles(pdf("comprovante.pdf"));
    await expect(documentos.getByText(rotulo, { exact: true })).toBeVisible();
  });
});
