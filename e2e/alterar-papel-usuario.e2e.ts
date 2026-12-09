import { expect, test, type Page } from "@playwright/test";

import { abrirPessoa } from "./support/abrir-pessoa";
import { login } from "./support/criar-cliente";

const anuncio = (page: Page, texto: string) => page.getByRole("status").filter({ hasText: texto });

const botao = (page: Page, nome: string) => page.getByRole("button", { name: nome, exact: true });

async function cadastrarFuncionario(page: Page, nome: string) {
  await page.goto("/admin/usuarios/novo");
  await page.getByLabel("Nome").fill(nome);
  await page
    .getByLabel("E-mail")
    .fill(`e2e-papel-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@rigonicontabil.local`);
  await page.getByLabel("Papel").selectOption("funcionario");
  await page.getByRole("button", { name: "Cadastrar" }).click();
  await expect(page.locator("p.font-mono")).toBeVisible();
}

async function confirmar(page: Page, acao: "Promover" | "Rebaixar") {
  await botao(page, acao).click();
  await botao(page, `Confirmar: ${acao.toLowerCase()}`).click();
}

test("Admin promove Funcionário a Líder, é barrado num segundo no mesmo Setor e só consegue após rebaixar o primeiro", async ({
  page,
}) => {
  await login(page, "admin@rigonicontabil.local", "admin123");
  await expect(page).toHaveURL("/");

  const primeiro = `Primeiro Papel ${Date.now()}`;
  const segundo = `Segundo Papel ${Date.now()}`;
  await cadastrarFuncionario(page, primeiro);
  await cadastrarFuncionario(page, segundo);

  await abrirPessoa(page, primeiro);
  await confirmar(page, "Promover");
  await expect(anuncio(page, `${primeiro} agora é Líder de setor.`)).toHaveCount(1);
  await expect(botao(page, "Rebaixar")).toBeVisible();

  await abrirPessoa(page, segundo);
  await confirmar(page, "Promover");
  await expect(page.getByText("Rebaixe-o a Funcionário antes de promover outro")).toBeVisible();

  await abrirPessoa(page, primeiro);
  await confirmar(page, "Rebaixar");
  await expect(anuncio(page, `${primeiro} agora é Funcionário.`)).toHaveCount(1);

  await abrirPessoa(page, segundo);
  await confirmar(page, "Promover");
  await expect(botao(page, "Rebaixar")).toBeVisible();
  await confirmar(page, "Rebaixar");
  await expect(botao(page, "Promover")).toBeVisible();
});
