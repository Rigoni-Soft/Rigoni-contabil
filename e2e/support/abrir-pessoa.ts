import { expect, type Page } from "@playwright/test";

export async function abrirPessoa(page: Page, nome: string): Promise<void> {
  await page.goto("/administrativo/funcionarios");
  await page.getByLabel("Buscar por nome").fill(nome);
  await expect(page.getByRole("link", { name: new RegExp(nome) })).toHaveCount(1);
  await page.getByRole("link", { name: new RegExp(nome) }).click();
  await expect(page.getByRole("heading", { name: nome })).toBeVisible();
}
