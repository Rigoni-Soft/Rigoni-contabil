import { expect, test } from "./fixtures";
import { adminLocal } from "./support/admin-local";
import { cnpjUnico, empresaUnica, login } from "./support/criar-cliente";

const admin = adminLocal();
const EMAIL = `societario.${Date.now()}@rigonicontabil.local`;
const EMPRESA = empresaUnica("Busca do Societário E2E Ltda");
const clienteId = crypto.randomUUID();
let usuarioId = "";

test.describe("Societário na busca de Clientes (#495)", () => {
  test.beforeAll(async () => {
    const usuario = await admin.auth.admin.createUser({
      email: EMAIL,
      password: "func123",
      email_confirm: true,
    });
    if (usuario.error) throw usuario.error;
    usuarioId = usuario.data.user.id;
    const perfil = await admin.from("perfis").insert({
      id: usuarioId,
      nome: "Funcionário do Societário E2E",
      email: EMAIL,
      papel: "funcionario",
      setor: "societario",
      senha_trocada_em: new Date().toISOString(),
    });
    if (perfil.error) throw perfil.error;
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

  test("o Funcionário acha e abre um Cliente de que não é Responsável", async ({ page }) => {
    await login(page, EMAIL, "func123");
    await expect(page).toHaveURL("/");

    await page.getByLabel(/empresa ou cnpj/i).fill(EMPRESA);
    await page.getByRole("option", { name: new RegExp(EMPRESA) }).click();

    await expect(
      page.getByRole("heading", { name: "Visualizar cadastro operacional" }),
    ).toBeVisible();
    await expect(page.getByLabel(/^Empresa/)).toHaveValue(EMPRESA);
    await expect(page.getByRole("button", { name: "Salvar Responsável" })).toHaveCount(0);
  });
});
