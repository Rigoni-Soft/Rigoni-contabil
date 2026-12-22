import { expect, test } from "./fixtures";
import { adminLocal } from "./support/admin-local";
import { cnpjUnico, empresaUnica, login } from "./support/criar-cliente";
import { criarUsuario, SENHA_DE_TESTE } from "./support/criar-usuario";

const ADM = ["funcionario.adm@rigonicontabil.local", "func123"] as const;
const URL_DA_FICHA = /\/admin\/formularios\/[0-9a-f-]{36}$/;
const admin = adminLocal();
const marca = Date.now();
const EMAIL_SOCIETARIO = `societario.painel.${marca}@rigonicontabil.local`;
const clientes: string[] = [];
const fichasSemCliente: string[] = [];
let societarioId = "";

async function criarClienteSemStorage(base: string, fimDaResponsabilidade?: string) {
  const id = crypto.randomUUID();
  const { error } = await admin.from("clientes").insert({
    id,
    empresa: empresaUnica(base),
    cnpj: cnpjUnico(),
    regime: "simples_nacional",
    origem: "abertura",
    ...(fimDaResponsabilidade && { data_fim_responsabilidade: fimDaResponsabilidade }),
  });
  if (error) throw error;
  clientes.push(id);
  return id;
}

test.describe("Baixa, reativação e cancelamento da Ficha, dashboard do Societário", () => {
  test.beforeAll(async () => {
    societarioId = await criarUsuario(admin, {
      nome: "Societário Painel E2E",
      email: EMAIL_SOCIETARIO,
      papel: "funcionario",
      setor: "societario",
    });
  });

  test.afterAll(async () => {
    await admin.from("fichas").delete().in("cliente_id", clientes);
    await admin.from("fichas").delete().in("id", fichasSemCliente);
    for (const id of clientes) await admin.from("clientes").delete().eq("id", id);
    await admin.auth.admin.deleteUser(societarioId);
  });

  test("o ADM abre a Ficha de baixa: o erro aparece em cada campo e, preenchida, abre a Ficha", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const id = await criarClienteSemStorage("Baixa E2E Ltda");
    await login(page, ...ADM);
    await expect(page).toHaveURL("/administrativo");

    await page.goto(`/clientes/${id}`);
    await page.getByRole("button", { name: "Abrir Ficha de baixa" }).click();
    await page.getByRole("button", { name: "Confirmar: abrir ficha de baixa" }).click();

    await expect(page.getByText("Informe a data de fim da responsabilidade.")).toBeVisible();
    await expect(page.getByText("Escreva o motivo da baixa.")).toBeVisible();
    await expect(page.getByLabel(/Fim da responsabilidade/)).toHaveAttribute(
      "aria-invalid",
      "true",
    );

    await page.getByLabel(/Fim da responsabilidade/).fill("2027-01-31");
    await page.getByLabel("Motivo da baixa (obrigatório)").fill("Encerrou as atividades");
    await page.getByRole("button", { name: "Confirmar: abrir ficha de baixa" }).click();

    await expect(page).toHaveURL(URL_DA_FICHA);
  });

  test("o ADM reativa a empresa baixada e cai na Ficha de alteração", async ({ page }) => {
    test.setTimeout(120_000);
    const id = await criarClienteSemStorage("Reativar E2E Ltda", "2026-01-31");
    await login(page, ...ADM);
    await expect(page).toHaveURL("/administrativo");

    await page.goto(`/clientes/${id}`);
    await expect(
      page.getByText(/Empresa baixada: a responsabilidade terminou em 31\/01\/2026/),
    ).toBeVisible();
    await page.getByRole("button", { name: "Reativar" }).click();

    await expect(page).toHaveURL(URL_DA_FICHA);
  });

  test("o ADM cancela a Ficha em rascunho: o Confirmar explica o que falta e o motivo vale", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await login(page, ...ADM);
    await expect(page).toHaveURL("/administrativo");
    await page.goto("/admin/formularios/nova");
    await page.getByLabel(/Razão social, 1ª opção/).fill(`Cancelar E2E ${marca} Ltda`);
    await page.getByLabel(/Data de início/).fill("2026-12-15");
    await page.getByLabel(/Regime/).selectOption("simples_nacional");
    await page.getByRole("button", { name: /Atividade/ }).click();
    await expect(page).toHaveURL(URL_DA_FICHA);
    fichasSemCliente.push(page.url().split("/").pop() ?? "");

    await page.getByRole("button", { name: "Cancelar formulário" }).click();
    const confirmar = page.getByRole("button", { name: "Confirmar: cancelar formulário" });
    await expect(confirmar).toHaveAccessibleDescription("Escreva o motivo para confirmar.");

    await page.getByLabel("Motivo do cancelamento (obrigatório)").fill("Cliente desistiu");
    await confirmar.click();

    await expect(page.getByText("Formulário cancelado").first()).toBeVisible();
  });

  test("o Societário vê os cards e a lista de providências em aberto", async ({ page }) => {
    await login(page, EMAIL_SOCIETARIO, SENHA_DE_TESTE);
    await expect(page).not.toHaveURL(/\/login/);

    await page.goto("/societario");
    const cards = page.getByRole("navigation", { name: "Resumo do Societário" });
    await expect(cards.getByText("Formulários para concluir")).toBeVisible();
    await expect(cards.getByText("Providências vencidas")).toBeVisible();
    await expect(cards.getByText("Vencem em 7 dias")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Providências em aberto" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Providenciar" })).toHaveCount(0);

    await cards.getByRole("link", { name: /Providências vencidas/ }).click();
    await expect(page).toHaveURL(/\/societario\/providencias\?filtro=vencidas/);
    await expect(page.getByRole("heading", { name: "Providências vencidas" })).toBeVisible();

    await page.goto("/societario");
    await page.getByRole("link", { name: "Ver providências em aberto" }).click();
    await expect(page).toHaveURL(/\/societario\/providencias$/);
    await expect(page.getByRole("heading", { name: "Providências em aberto" })).toBeVisible();
  });
});
