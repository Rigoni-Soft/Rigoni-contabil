import { expect, test } from "./fixtures";
import { adminLocal } from "./support/admin-local";
import { cnpjUnico, empresaUnica, gravarClienteDoE2E, login } from "./support/criar-cliente";
import { criarUsuario, SENHA_DE_TESTE } from "./support/criar-usuario";

const admin = adminLocal();
const EMAIL = `societario.${Date.now()}@rigonicontabil.local`;
const EMPRESA = empresaUnica("Busca do Societário E2E Ltda");
const clienteId = crypto.randomUUID();
let usuarioId = "";

test.describe("Societário na busca de Clientes (#495)", () => {
  test.beforeAll(async () => {
    usuarioId = await criarUsuario(admin, {
      nome: "Funcionário do Societário E2E",
      email: EMAIL,
      papel: "funcionario",
      setor: "societario",
    });
    const cliente = await admin.from("clientes").insert({
      id: clienteId,
      empresa: EMPRESA,
      cnpj: cnpjUnico(),
      regime: "simples_nacional",
    });
    if (cliente.error) throw cliente.error;
  });

  test.afterAll(async () => {
    await admin.from("clientes").delete().eq("id", clienteId);
    await admin.auth.admin.deleteUser(usuarioId);
  });

  test("a busca sem resultado avisa que nenhum cliente foi encontrado", async ({ page }) => {
    await login(page, EMAIL, SENHA_DE_TESTE);
    await expect(page).toHaveURL("/societario");

    await page.getByLabel(/empresa ou cnpj/i).fill(empresaUnica("Inexistente E2E Ltda"));

    await expect(
      page.getByRole("status").filter({ hasText: "Nenhum cliente encontrado." }),
    ).toHaveCount(1);
    await expect(page.getByRole("option")).toHaveCount(0);
  });

  test("o Funcionário acha e abre um Cliente de que não é Responsável", async ({ page }) => {
    await login(page, EMAIL, SENHA_DE_TESTE);
    await expect(page).toHaveURL("/societario");
    await expect(page.getByRole("heading", { name: "Formulários", exact: true })).toBeVisible();

    await page.getByLabel(/empresa ou cnpj/i).fill(EMPRESA);
    await page.getByRole("option", { name: new RegExp(EMPRESA) }).click();

    await expect(page).toHaveURL(`/clientes/${clienteId}?voltarPara=/societario`);
    await expect(page.getByRole("heading", { level: 1, name: EMPRESA })).toBeVisible();
    await expect(page.getByText("Simples Nacional", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Abrir formulário de alteração" })).toBeVisible();
    await expect(page.getByLabel("Observações gerais")).toHaveCount(0);
    await expect(page.getByLabel(/^Empresa/)).toHaveCount(0);
  });

  test("o Funcionário abre o contrato social, sem o botão de anexar do cartão", async ({
    page,
  }) => {
    const empresa = empresaUnica("Contrato do Societário E2E Ltda");
    const cnpj = await gravarClienteDoE2E(empresa);
    try {
      await login(page, EMAIL, SENHA_DE_TESTE);
      await expect(page).toHaveURL("/societario");

      await page.getByLabel(/empresa ou cnpj/i).fill(empresa);
      await page.getByRole("option", { name: new RegExp(empresa) }).click();
      await expect(page.getByRole("heading", { level: 1, name: empresa })).toBeVisible();

      const assinado = page.context().waitForEvent("request", (pedido) => {
        const url = pedido.url();
        return url.includes("/object/sign/documentos-clientes/") && url.includes("token=");
      });
      await page.getByRole("button", { name: /^Abrir em nova aba: Contrato social/ }).click();
      await assinado;
      await expect(page.getByRole("button", { name: "Anexar alteração", exact: true })).toHaveCount(
        0,
      );
    } finally {
      await admin.from("clientes").delete().eq("cnpj", cnpj);
    }
  });
});
