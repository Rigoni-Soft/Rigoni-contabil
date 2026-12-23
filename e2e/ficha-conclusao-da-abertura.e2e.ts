import type { Page } from "@playwright/test";

import { expect, test } from "./fixtures";
import { adminLocal } from "./support/admin-local";
import { cnpjUnico, login } from "./support/criar-cliente";
import { criarUsuario, SENHA_DE_TESTE } from "./support/criar-usuario";

const ADM = ["funcionario.adm@rigonicontabil.local", "func123"] as const;
const ADMIN = ["admin@rigonicontabil.local", "admin123"] as const;
const OBRIGATORIAS_DO_SIMPLES = [
  "Procuração do escritório",
  "Contrato de prestação de serviços",
  "Código do Cliente no sistema contábil",
  "Código do Simples Nacional",
  "Receita Estadual",
];

async function trocarDeUsuario(page: Page, email: string, senha: string) {
  await page.context().clearCookies();
  await login(page, email, senha);
  await expect(page).not.toHaveURL(/\/login/);
}

test.describe("Formulário de abertura até o Cliente", () => {
  test("o ADM preenche, o Admin confirma, o Societário verifica, providencia, conclui e o Cliente existe", async ({
    page,
  }) => {
    test.setTimeout(240_000);
    const marca = Date.now();
    const societario = `societario.e2e.${marca}@rigonicontabil.local`;
    await criarUsuario(adminLocal(), {
      nome: "Societário E2E",
      email: societario,
      papel: "funcionario",
      setor: "societario",
    });
    const razaoSocial = `Padaria Conclusão E2E ${marca} Ltda`;
    const cnpj = cnpjUnico();

    await login(page, ...ADM);
    await expect(page).toHaveURL("/administrativo");
    await page.goto("/admin/formularios/nova");
    await page.getByLabel(/Razão social, 1ª opção/).fill(razaoSocial);
    await page.getByLabel(/Data de início/).fill("2026-12-15");
    await page.getByLabel(/Regime/).selectOption("simples_nacional");

    await page.getByRole("button", { name: /Atividade/ }).click();
    await expect(page).toHaveURL(/\/admin\/formularios\/[0-9a-f-]{36}$/);
    const urlDaFicha = page.url();
    await page.getByLabel("Descrição ou CNAE").fill("4721102");
    await page
      .getByRole("button", { name: /^Definir como principal/ })
      .first()
      .click();
    await expect(page.getByText("Nenhuma atividade principal escolhida.")).toBeHidden();

    await page.getByRole("button", { name: /Contatos/ }).click();
    await page.getByRole("button", { name: "Adicionar contato" }).click();
    await page.getByLabel("Nome", { exact: true }).fill("Carlos Pereira");
    await page.getByLabel("Telefone").fill(`119${String(marca).slice(-8)}`);

    await page.getByRole("button", { name: /Sócios/ }).click();
    await page.getByRole("button", { name: "Adicionar sócio" }).click();
    await page.getByLabel("Nome", { exact: true }).fill("Carlos Pereira");
    await page.getByLabel("CPF", { exact: true }).fill("52998224725");
    await page.getByLabel("Participação (%)").fill("100");

    await page.getByRole("button", { name: /Revisão/ }).click();
    await page.getByRole("button", { name: "Enviar" }).click();
    await expect(page.getByText("O formulário foi enviado.")).toBeVisible();

    await trocarDeUsuario(page, ...ADMIN);
    await page.goto("/");
    await page.getByRole("link", { name: /Aguardando confirmação \d+/ }).click();
    await expect(page).toHaveURL(/fila=confirmar/);
    await page.getByRole("link", { name: new RegExp(razaoSocial) }).click();
    await expect(page).toHaveURL(urlDaFicha);
    await page.getByRole("button", { name: "Confirmar", exact: true }).click();
    const situacao = page.getByRole("region", { name: "Situação do formulário" });
    await expect(situacao.getByText("Confirmado", { exact: true })).toBeVisible();

    await trocarDeUsuario(page, societario, SENHA_DE_TESTE);
    await page.goto("/");
    await page.getByRole("link", { name: /Aberturas pendentes \d+/ }).click();
    await expect(page).toHaveURL(/fila=aberturas/);
    const linha = page.getByRole("listitem").filter({ hasText: razaoSocial });
    await expect(linha.getByRole("button", { name: "Providenciar" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await linha.getByRole("link", { name: /^Verificar/ }).click();
    await expect(page).toHaveURL(urlDaFicha);
    await page.getByRole("button", { name: "Está tudo certo" }).click();
    await expect(page).toHaveURL(`${urlDaFicha}/providencias`);
    for (const nome of OBRIGATORIAS_DO_SIMPLES) {
      await page
        .getByRole("group", { name: nome, exact: true })
        .getByLabel("Estado")
        .selectOption("feito");
    }
    await page.getByRole("button", { name: "Salvar", exact: true }).click();
    await expect(page.getByText("Providências salvas.")).toBeVisible();
    await expect(page.getByText(/Faltam para concluir/)).toBeHidden();

    await page.getByLabel(/^CNPJ/).fill(cnpj);
    await page.getByRole("button", { name: "Concluir", exact: true }).click();
    await expect(page.getByText("Abertura concluída. O Cliente foi criado.")).toBeVisible();
    await page.getByRole("link", { name: "Abrir o Cliente" }).click();
    await expect(page).toHaveURL(/\/clientes\/[0-9a-f-]{36}/);

    const { data } = await adminLocal().from("clientes").select("cnpj").eq("cnpj", cnpj);
    expect(data).toHaveLength(1);
  });

  test("o Admin devolve, deixa de ver os passos e o ADM é avisado no sino", async ({ page }) => {
    test.setTimeout(240_000);
    const motivo = `Falta o telefone ${Date.now()}`;

    await login(page, ...ADM);
    await expect(page).toHaveURL("/administrativo");
    await page.goto("/admin/formularios/nova");
    await page
      .getByLabel(/Razão social, 1ª opção/)
      .fill(`Padaria Devolvida E2E ${Date.now()} Ltda`);
    await page.getByLabel(/Data de início/).fill("2026-12-15");
    await page.getByLabel(/Regime/).selectOption("simples_nacional");
    await page.getByRole("button", { name: /Revisão/ }).click();
    await page.getByRole("button", { name: "Enviar ao Admin" }).click();
    await expect(page.getByText("O formulário foi enviado.")).toBeVisible();
    const urlDaFicha = page.url();

    await trocarDeUsuario(page, ...ADMIN);
    await page.goto(urlDaFicha);
    await page.getByRole("button", { name: "Devolver", exact: true }).click();
    await page.getByLabel(/Motivo da devolução/).fill(motivo);
    await page.getByRole("button", { name: "Confirmar: devolver" }).click();
    await expect(page.getByText(/O formulário está com o ADM para correção/)).toBeVisible();

    await trocarDeUsuario(page, ...ADM);
    await page.getByRole("button", { name: /^Notificações/ }).click();
    await expect(
      page.getByText(new RegExp(`Formulário devolvido\\. .*Motivo: ${motivo}`)),
    ).toBeVisible();
  });
});
