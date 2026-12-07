import { expect, test } from "./fixtures";
import { adminLocal } from "./support/admin-local";
import { login } from "./support/criar-cliente";

const admin = adminLocal();

function linhaSucessoSeed(page: import("@playwright/test").Page) {
  return page.getByRole("row").filter({ hasText: "funcionario.sn@rigonicontabil.local" });
}

function linhaFalhaSeed(page: import("@playwright/test").Page) {
  return page.getByRole("row").filter({ hasText: "CNPJ de teste" });
}

test.describe("Feed de auditoria (Admin only)", () => {
  test.beforeEach(async () => {
    const { error } = await admin
      .from("registros_auditoria")
      .update({ criado_em: new Date().toISOString() })
      .in("id", ["77777777-7777-7777-7777-777777777777", "66666666-6666-6666-6666-666666666666"]);
    if (error) throw error;
  });

  test("Admin vê o feed com o registro de exemplo do seed", async ({ page }) => {
    await login(page, "admin@rigonicontabil.local", "admin123");
    await expect(page).toHaveURL("/");

    await page.goto("/admin/auditoria");

    await expect(page).toHaveURL(/\/admin\/auditoria$/);
    await expect(linhaSucessoSeed(page)).toBeVisible();
    await expect(linhaSucessoSeed(page)).toContainText("usuario.criar");
  });

  test("Funcionário é redirecionado pra fora do feed de auditoria", async ({ page }) => {
    await login(page, "funcionario.sn@rigonicontabil.local", "func123");
    await expect(page).toHaveURL("/simples-nacional");

    await page.goto("/admin/auditoria");

    await expect(page).toHaveURL("/simples-nacional");
  });

  test("Admin filtra o feed por resultado e vê só o que combina", async ({ page }) => {
    await login(page, "admin@rigonicontabil.local", "admin123");
    await expect(page).toHaveURL("/");
    await page.goto("/admin/auditoria");
    await expect(linhaFalhaSeed(page)).toBeVisible();
    await expect(linhaSucessoSeed(page)).toBeVisible();

    await page.getByLabel("Resultado").selectOption("falha");
    await page.getByRole("button", { name: "Filtrar" }).click();

    await expect(linhaFalhaSeed(page)).toBeVisible();
    await expect(linhaSucessoSeed(page)).not.toBeVisible();

    await page.getByRole("button", { name: "Limpar" }).click();
    await expect(linhaSucessoSeed(page)).toBeVisible();
  });

  test("a coluna Ator mostra o nome do usuário, nunca o id", async ({ page }) => {
    await login(page, "admin@rigonicontabil.local", "admin123");
    await expect(page).toHaveURL("/");

    await page.goto("/admin/auditoria");

    await expect(linhaSucessoSeed(page)).toContainText("Admin de Teste");
    await expect(linhaSucessoSeed(page)).not.toContainText("11111111-1111-1111-1111-111111111111");
  });

  test("Admin filtra por ator escolhendo o nome na lista (sem acento, qualquer ordem)", async ({
    page,
  }) => {
    const alvo = `e2e-filtro-ator-${crypto.randomUUID()}`;
    const linhaQueSoARespostaDaBuscaTraz = page.getByRole("row").filter({ hasText: alvo });
    const deOutroAtor = linhaSucessoSeed(page).filter({ hasText: "usuario.criar" });

    await login(page, "admin@rigonicontabil.local", "admin123");
    await expect(page).toHaveURL("/");
    await page.goto("/admin/auditoria");
    const campo = page.getByLabel("Ator");

    await campo.fill("si");
    await expect(page.getByText("Digite ao menos 3 letras.").first()).toBeVisible();

    await campo.fill("simples FUNCIONARIO");
    await page.getByRole("option", { name: /Funcionário Simples Nacional/ }).click();
    await expect(page.getByRole("button", { name: "Remover ator" })).toBeVisible();
    await expect(deOutroAtor).toBeVisible();

    const { error } = await admin.from("registros_auditoria").insert({
      id: crypto.randomUUID(),
      ator: "22222222-2222-2222-2222-222222222222",
      setor: "simples_nacional",
      acao: "teste.filtro_ator",
      alvo,
      resultado: "sucesso",
    });
    if (error) throw error;
    await expect(linhaQueSoARespostaDaBuscaTraz).toHaveCount(0);
    await page.getByRole("button", { name: "Filtrar" }).click();

    await expect(linhaQueSoARespostaDaBuscaTraz).toBeVisible();
    await expect(deOutroAtor).toHaveCount(0);

    await page.getByRole("button", { name: "Limpar" }).click();
    await expect(deOutroAtor).toBeVisible();
  });

  test("Admin filtra por alvo sem acento, com as palavras em qualquer ordem", async ({ page }) => {
    const marca = crypto.randomUUID();
    const { error } = await admin.from("registros_auditoria").insert({
      id: crypto.randomUUID(),
      ator: "22222222-2222-2222-2222-222222222222",
      setor: "simples_nacional",
      acao: "teste.filtro_alvo",
      alvo: `Padaria Conceição ${marca}`,
      resultado: "sucesso",
    });
    if (error) throw error;

    await login(page, "admin@rigonicontabil.local", "admin123");
    await expect(page).toHaveURL("/");
    await page.goto("/admin/auditoria");
    await expect(linhaFalhaSeed(page)).toBeVisible();

    await page.getByLabel("Alvo").fill(`${marca} CONCEICAO`);
    await page.getByRole("button", { name: "Filtrar" }).click();

    await expect(page.getByRole("row").filter({ hasText: marca })).toBeVisible();
    await expect(linhaFalhaSeed(page)).toHaveCount(0);
  });

  test("preencher só uma ponta do período mostra aviso e não filtra", async ({ page }) => {
    await login(page, "admin@rigonicontabil.local", "admin123");
    await expect(page).toHaveURL("/");
    await page.goto("/admin/auditoria");

    await page.getByLabel("De", { exact: true }).fill("2026-09-01");
    await page.getByRole("button", { name: "Filtrar" }).click();

    await expect(page.getByText("Informe as duas datas do período (De e Até).")).toBeVisible();
    await expect(linhaFalhaSeed(page)).toBeVisible();
    await expect(linhaSucessoSeed(page)).toBeVisible();
  });
});
