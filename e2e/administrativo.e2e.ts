import { expect, test } from "@playwright/test";

import { adminLocal } from "./support/admin-local";
import { cnpjUnico, empresaUnica, login } from "./support/criar-cliente";

async function criarCliente(empresa: string): Promise<void> {
  const { error } = await adminLocal().rpc("criar_cliente", {
    p_id: crypto.randomUUID(),
    p_empresa: empresa,
    p_cnpj: cnpjUnico(),
    p_regime: "lucro_presumido",
    p_contrato_social_caminho: null,
    p_alteracoes: [],
  });
  if (error) throw new Error(`Falha ao criar o Cliente: ${error.message}`);
}

test.describe("Home do ADM (#390)", () => {
  test(
    "o ADM cai na busca e vai às telas pelos botões do Administrativo",
    { tag: "@smoke" },
    async ({ page }) => {
      await login(page, "funcionario.adm@rigonicontabil.local", "func123");

      await expect(page).toHaveURL("/administrativo");
      await expect(page.getByRole("heading", { name: "Resumo do setor" })).toBeVisible();
      await expect(page.getByLabel("Empresa ou CNPJ")).toBeVisible();

      await page.getByRole("link", { name: "Setores", exact: true }).click();
      await expect(page.getByRole("heading", { name: "Setores", exact: true })).toBeVisible();
      await expect(page.getByRole("link", { name: "Criar setor" })).toBeVisible();
      await expect(page.getByRole("link", { name: /^Simples Nacional/ })).toBeVisible();

      await page.getByRole("link", { name: "Voltar" }).click();
      await page.getByRole("link", { name: "Funcionários e Líderes" }).click();
      await expect(page).toHaveURL("/administrativo/funcionarios");
    },
  );

  test("o ADM abre o cadastro pela busca, corrige a empresa e vê o resultado (#429)", async ({
    page,
  }) => {
    const empresa = empresaUnica("Cadastro ADM E2E Ltda");
    const corrigida = `${empresa} Corrigida`;
    await criarCliente(empresa);
    await login(page, "funcionario.adm@rigonicontabil.local", "func123");
    await expect(page).toHaveURL("/administrativo");

    await page.getByLabel(/empresa ou cnpj/i).fill(empresa);
    await page.getByText(empresa).click();
    await expect(page.getByRole("heading", { name: "Editar cadastro operacional" })).toBeVisible();
    await page.getByLabel(/^Empresa/).fill(corrigida);
    await page.getByRole("button", { name: "Salvar dados" }).click();

    await expect(page.getByText("Dados do Cliente atualizados.")).toBeVisible();
    await page.reload();
    await expect(page.getByLabel(/^Empresa/)).toHaveValue(corrigida);
    await expect(page.getByLabel("Regime", { exact: true })).toHaveValue("Lucro Presumido");
    await expect(page.getByRole("button", { name: "Salvar Responsável" })).toHaveCount(0);
  });

  test("quem não é do ADM é barrado", async ({ page }) => {
    await login(page, "funcionario.sn@rigonicontabil.local", "func123");
    await expect(page).toHaveURL("/simples-nacional");

    await page.goto("/administrativo/setores");

    await expect(page).toHaveURL("/simples-nacional");
  });
});
