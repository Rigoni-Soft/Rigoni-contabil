import type { Page } from "@playwright/test";

import { esperarHidratacao, expect, test } from "./fixtures";
import { criarClienteComoAdmin, empresaUnica, login } from "./support/criar-cliente";

const SINO = /Notificações/;

async function entrarComoLider(page: Page) {
  await login(page, "lider.sn@rigonicontabil.local", "lider123");
  await expect(page).toHaveURL("/simples-nacional");
}

async function naoVistos(page: Page): Promise<number> {
  const selo = page.getByTestId("selo-notificacoes");
  return (await selo.count()) === 0 ? 0 : Number((await selo.textContent()) ?? 0);
}

test.describe("Sino de Avisos de cadastro (#143)", () => {
  test("Líder vê o aviso de novo Cliente; abrir não marca; o clique marca e leva ao Cliente @smoke", async ({
    page,
    browser,
  }) => {
    const empresa = empresaUnica("Sino E2E Ltda");
    const admin = await (await browser.newContext()).newPage();
    await criarClienteComoAdmin(admin, empresa);

    await entrarComoLider(page);
    await expect.poll(() => naoVistos(page)).toBeGreaterThan(0);
    const antes = await naoVistos(page);

    await page.getByRole("button", { name: SINO }).click();
    const aviso = page.getByRole("button", { name: /Novo cliente/ }).first();
    await expect(aviso).toHaveAttribute("data-visto", "false");
    expect(await naoVistos(page)).toBe(antes);

    await aviso.click();
    await expect(page).toHaveURL(/\/clientes\/[0-9a-f-]{36}\?voltarPara=%2Fsimples-nacional$/);
    await expect(page.getByLabel("Empresa")).toHaveValue(empresa);
    await expect.poll(() => naoVistos(page)).toBe(antes - 1);
  });

  test("Admin vê o sino, mas não recebe Aviso de cadastro", async ({ page }) => {
    await login(page, "admin@rigonicontabil.local", "admin123");
    await expect(page).toHaveURL("/");

    await page.getByRole("button", { name: SINO }).click();
    const modal = page.getByRole("dialog", { name: "Notificações" });

    await expect(modal).toBeVisible();
    await expect(modal.getByRole("button", { name: /Novo cliente/ })).toHaveCount(0);
  });

  test("polling: aviso criado por outra sessão entra no contador em até 30 s (relógio controlado)", async ({
    page,
    browser,
  }) => {
    await entrarComoLider(page);
    await page.clock.install();
    await page.reload();
    await esperarHidratacao(page);
    const antes = await naoVistos(page);

    const admin = await (await browser.newContext()).newPage();
    await criarClienteComoAdmin(admin, empresaUnica("Sino Polling E2E Ltda"));

    await page.clock.fastForward(31_000);
    await expect.poll(() => naoVistos(page)).toBe(antes + 1);
  });

  test("o modal é modal de verdade: foco preso, Esc fecha e devolve o foco ao sino, o véu fecha", async ({
    page,
  }) => {
    await entrarComoLider(page);
    const sino = page.getByRole("button", { name: SINO });
    const modal = page.getByRole("dialog", { name: "Notificações" });

    await sino.click();
    await expect(modal).toBeVisible();
    await expect(page.getByRole("button", { name: "Fechar notificações" })).toBeFocused();

    for (let i = 0; i < 8; i++) await page.keyboard.press("Tab");
    expect(await page.evaluate(() => !!document.activeElement?.closest("dialog"))).toBe(true);

    await page.keyboard.press("Escape");
    await expect(modal).toBeHidden();
    await expect(sino).toBeFocused();

    await sino.click();
    await expect(modal).toBeVisible();
    await page.mouse.click(5, 5);
    await expect(modal).toBeHidden();
  });
});
