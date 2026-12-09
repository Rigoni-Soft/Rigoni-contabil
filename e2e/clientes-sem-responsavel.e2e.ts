import { expect, test } from "./fixtures";
import { adminLocal } from "./support/admin-local";
import { cnpjUnico, login } from "./support/criar-cliente";

const admin = adminLocal();
const SUFIXO = `${Date.now()}`.slice(-6);
const EMPRESA = `AAA Sem Responsavel E2E ${SUFIXO} Ltda`;
const FUNCIONARIO = "Funcionário Simples Nacional";

test.describe("Clientes sem Responsável (#416, #417, #418)", () => {
  let clienteId = "";

  test.beforeAll(async () => {
    clienteId = crypto.randomUUID();
    const criado = await admin.from("clientes").insert({
      id: clienteId,
      empresa: EMPRESA,
      cnpj: cnpjUnico(),
      regime: "simples_nacional",
    });
    if (criado.error) throw criado.error;
  });

  test.afterAll(async () => {
    await admin.from("clientes").delete().eq("id", clienteId);
  });

  test("Líder do SN vê o card, a lista e a faixa, e a faixa some ao atribuir o Responsável", async ({
    page,
  }) => {
    await login(page, "lider.sn@rigonicontabil.local", "lider123");
    await expect(page).toHaveURL("/");

    await page.goto("/simples-nacional");
    await page.getByRole("link", { name: /Sem responsável/ }).click();

    await expect(page).toHaveURL(/\/clientes\/resumo\/sem-responsavel$/);
    await expect(page.getByRole("heading", { name: "Sem responsável" })).toBeVisible();
    const linha = page.getByRole("link").filter({ hasText: EMPRESA });
    await expect(linha).toBeVisible();

    await linha.click();
    await expect(page.getByText("Cliente sem Responsável neste Setor")).toBeVisible();

    const campo = page.getByLabel("Responsável", { exact: true });
    await campo.focus();
    await campo.selectOption({ label: FUNCIONARIO });
    await page.getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(page).toHaveURL(/\/clientes\/resumo\/sem-responsavel$/);
    await expect(page.getByRole("link").filter({ hasText: EMPRESA })).toHaveCount(0);

    await page.goto(`/clientes/${clienteId}`);
    await expect(page.getByLabel("Responsável", { exact: true })).toHaveValue(/.+/);
    await expect(page.getByText("Cliente sem Responsável neste Setor")).toHaveCount(0);
  });
});
