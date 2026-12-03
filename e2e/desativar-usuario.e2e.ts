import { expect, test } from "@playwright/test";

import { login } from "./support/criar-cliente";

test("Admin desativa um Funcionário e ele não consegue mais logar", async ({ page }) => {
  await login(page, "admin@rigonicontabil.local", "admin123");
  await expect(page).toHaveURL("/");
  await page.goto("/admin/usuarios/novo");
  await page.getByLabel("Nome").fill("Funcionário que Fica");
  await page.getByLabel("E-mail").fill(`e2e-fica-${Date.now()}@rigonicontabil.local`);
  await page.getByLabel("Papel").selectOption("funcionario");
  await page.getByRole("button", { name: "Cadastrar" }).click();
  await expect(page.locator("p.font-mono")).toBeVisible();

  await page.goto("/admin/usuarios/novo");
  const email = `e2e-desativar-${Date.now()}@rigonicontabil.local`;
  const nome = `Funcionário Desativar ${Date.now()}`;
  await page.getByLabel("Nome").fill(nome);
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Papel").selectOption("funcionario");
  await page.getByRole("button", { name: "Cadastrar" }).click();
  const senha = await page.locator("p.font-mono").innerText();

  await page.goto("/admin/usuarios");
  await expect(page.getByText("lider.rh@rigonicontabil.local")).toBeVisible();
  await expect(page.getByRole("button", { name: "Desativar Líder RH" })).toHaveCount(0);
  await page.getByRole("button", { name: `Desativar ${nome}` }).click();
  await page.getByRole("button", { name: `Cancelar desativação de ${nome}` }).click();
  await expect(page.getByRole("button", { name: `Desativar ${nome}` })).toBeFocused();

  await page.getByRole("button", { name: `Desativar ${nome}` }).click();
  await page.getByRole("button", { name: `Confirmar desativação de ${nome}` }).click();
  await expect(page.getByText(email)).toHaveCount(0);
  await expect(
    page.getByRole("status").filter({ hasText: `Desativação de ${nome} concluída.` }),
  ).toHaveCount(1);
  await expect(page.getByRole("group", { name: "Lista de usuários" })).toBeFocused();

  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/login$/);

  await login(page, email, senha);
  await expect(page.getByText("Conta desativada.")).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});
