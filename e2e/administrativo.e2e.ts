import { expect, test } from "@playwright/test";

import { login } from "./support/criar-cliente";

test.describe("Home do ADM (#390)", { tag: "@smoke" }, () => {
  test("o ADM cai em Setores e troca de aba", async ({ page }) => {
    await login(page, "funcionario.adm@rigonicontabil.local", "func123");

    await expect(page).toHaveURL("/administrativo/setores");
    await expect(page.getByRole("link", { name: "Setores", exact: true })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(page.getByRole("link", { name: /^Simples Nacional/ })).toBeVisible();
    await expect(page.getByRole("link", { name: "Criar setor" })).toBeVisible();

    await page.getByRole("link", { name: "Funcionários e Líderes" }).click();
    await expect(page).toHaveURL("/administrativo/funcionarios");
  });

  test("quem não é do ADM é barrado", async ({ page }) => {
    await login(page, "funcionario.sn@rigonicontabil.local", "func123");
    await expect(page).toHaveURL("/simples-nacional");

    await page.goto("/administrativo/setores");

    await expect(page).toHaveURL("/simples-nacional");
  });
});
