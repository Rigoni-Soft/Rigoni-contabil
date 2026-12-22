import { expect, test } from "./fixtures";
import { adminLocal } from "./support/admin-local";
import { cnpjUnico, empresaUnica, login } from "./support/criar-cliente";

const ADM = ["funcionario.adm@rigonicontabil.local", "func123"] as const;
const ADMIN = ["admin@rigonicontabil.local", "admin123"] as const;
const admin = adminLocal();
let clienteId = "";

test.describe("Setor isolado e tela do Cliente por abas para o Admin", () => {
  test.beforeAll(async () => {
    clienteId = crypto.randomUUID();
    const { error } = await admin.from("clientes").insert({
      id: clienteId,
      empresa: empresaUnica("Abas E2E Ltda"),
      cnpj: cnpjUnico(),
      regime: "simples_nacional",
      origem: "abertura",
    });
    if (error) throw error;
  });

  test.afterAll(async () => {
    await admin.from("fichas").delete().eq("cliente_id", clienteId);
    await admin.from("clientes").delete().eq("id", clienteId);
  });

  test("o ADM não entra no dashboard do Societário", async ({ page }) => {
    await login(page, ...ADM);
    await expect(page).toHaveURL("/administrativo");

    await page.goto("/societario");
    await expect(page).not.toHaveURL(/\/societario/);
  });

  test("o Admin vê a tela do Cliente separada em abas, cada uma com a sua parte", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await login(page, ...ADMIN);
    await expect(page).not.toHaveURL(/\/login/);

    await page.goto(`/clientes/${clienteId}`);
    const abas = page.getByRole("navigation", { name: "Seções do Cliente" });
    await expect(abas.getByRole("link", { name: "Cadastro operacional" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(page.getByLabel("Observações gerais")).toBeVisible();
    await expect(page.getByRole("button", { name: "Abrir Ficha de baixa" })).toHaveCount(0);

    await abas.getByRole("link", { name: "Societário" }).click();
    await expect(page).toHaveURL(/aba=societario/);
    await expect(page.getByRole("button", { name: "Abrir Ficha de baixa" })).toBeVisible();
    await expect(page.getByLabel("Observações gerais")).toHaveCount(0);

    await abas.getByRole("link", { name: "RH" }).click();
    await expect(page).toHaveURL(/aba=rh/);
    await expect(page.getByRole("button", { name: "Abrir Ficha de baixa" })).toHaveCount(0);
  });

  test("o ADM segue vendo a tela do Cliente inteira, sem abas", async ({ page }) => {
    await login(page, ...ADM);
    await expect(page).toHaveURL("/administrativo");

    await page.goto(`/clientes/${clienteId}`);
    await expect(page.getByRole("button", { name: "Abrir Ficha de baixa" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Seções do Cliente" })).toHaveCount(0);
  });
});
