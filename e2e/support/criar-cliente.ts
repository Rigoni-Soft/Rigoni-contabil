import { expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

import { adminLocal } from "./admin-local";
import { registrarClienteDoE2E } from "./manifesto-de-clientes";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0";

export async function login(page: Page, email: string, senha: string) {
  await page.goto("/login");
  await page.waitForFunction(() => {
    const form = document.querySelector("form");
    return !!form && Object.keys(form).some((chave) => chave.startsWith("__reactProps"));
  });
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(senha);
  await page.getByRole("button", { name: "Entrar" }).click();
  const desfecho = [
    page.waitForURL((url) => url.pathname !== "/login", { timeout: 30_000 }),
    page.getByRole("alert").first().waitFor({ timeout: 30_000 }),
  ].map((p) => p.catch(() => undefined));
  await Promise.race(desfecho);
}

export function pdf(nome: string) {
  return { name: nome, mimeType: "application/pdf", buffer: Buffer.from("conteúdo de teste") };
}

const PESOS_PRIMEIRO_DIGITO = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
const PESOS_SEGUNDO_DIGITO = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

function digitoVerificador(base: string, pesos: number[]): string {
  const soma = base
    .split("")
    .reduce((acumulado, digito, indice) => acumulado + Number(digito) * pesos[indice], 0);
  const resto = soma % 11;
  return String(resto < 2 ? 0 : 11 - resto);
}

export function empresaUnica(base: string): string {
  return `${base} ${Date.now().toString(36).toUpperCase()}`;
}

export function cnpjUnico(): string {
  const raiz = `${Date.now()}`.slice(-8) + "0001";
  const d1 = digitoVerificador(raiz, PESOS_PRIMEIRO_DIGITO);
  const d2 = digitoVerificador(raiz + d1, PESOS_SEGUNDO_DIGITO);
  const cnpj = raiz + d1 + d2;
  registrarClienteDoE2E(cnpj);
  return cnpj;
}

export async function atribuirResponsavelComoLider(cnpjDigits: string): Promise<string> {
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { error: erroLogin } = await supabase.auth.signInWithPassword({
    email: "lider.sn@rigonicontabil.local",
    password: "lider123",
  });
  if (erroLogin) throw new Error(`Falha ao autenticar Líder SN: ${erroLogin.message}`);

  const { data: cliente, error: erroCliente } = await supabase
    .from("clientes_basico")
    .select("id")
    .eq("cnpj", cnpjDigits)
    .single();
  if (erroCliente || !cliente) throw new Error(`Cliente não encontrado: ${erroCliente?.message}`);

  const { data: funcionario, error: erroFuncionario } = await supabase
    .from("perfis")
    .select("id")
    .eq("email", "funcionario.sn@rigonicontabil.local")
    .single();
  if (erroFuncionario || !funcionario) {
    throw new Error(`Funcionário não encontrado: ${erroFuncionario?.message}`);
  }

  const { error } = await supabase
    .from("cliente_responsaveis")
    .upsert(
      { cliente_id: cliente.id, setor: "simples_nacional", responsavel_id: funcionario.id },
      { onConflict: "cliente_id,setor" },
    );
  if (error) throw new Error(`Falha ao atribuir Responsável: ${error.message}`);
  return cliente.id as string;
}

type Regime = "simples_nacional" | "mei" | "lucro_presumido" | "lucro_real";

export async function gravarClienteDoE2E(
  empresa: string,
  regime: Regime = "simples_nacional",
  alteracoes: { numero: number; data: string }[] = [],
): Promise<string> {
  const admin = adminLocal();
  const id = crypto.randomUUID();
  const cnpj = cnpjUnico();
  const enviar = async (caminho: string) => {
    const { error } = await admin.storage
      .from("documentos-clientes")
      .upload(caminho, Buffer.from("conteúdo de teste"), { contentType: "application/pdf" });
    if (error) throw new Error(`Falha ao subir ${caminho}: ${error.message}`);
    return caminho;
  };
  const contrato = await enviar(`${id}/contrato-social/contrato-social.pdf`);
  const itens = [];
  for (const { numero, data } of alteracoes) {
    itens.push({
      id: crypto.randomUUID(),
      numero,
      data,
      arquivoCaminho: await enviar(`${id}/alteracoes-contratuais/${numero}-alteracao.pdf`),
    });
  }
  const { error } = await admin.rpc("criar_cliente", {
    p_id: id,
    p_empresa: empresa,
    p_cnpj: cnpj,
    p_regime: regime,
    p_contrato_social_caminho: contrato,
    p_alteracoes: itens,
  });
  if (error) throw new Error(`Falha ao criar o Cliente do e2e: ${error.message}`);
  return cnpj;
}

export async function criarClienteComoAdmin(
  page: Page,
  empresa: string,
  regime: Regime = "simples_nacional",
) {
  const cnpj = await gravarClienteDoE2E(empresa, regime);
  await login(page, "admin@rigonicontabil.local", "admin123");
  await expect(page).toHaveURL("/");
  return cnpj;
}

export async function criarClienteComAlteracao1(page: Page, empresa: string): Promise<string> {
  const cnpj = await gravarClienteDoE2E(empresa, "simples_nacional", [
    { numero: 1, data: "2026-02-01" },
  ]);
  await login(page, "admin@rigonicontabil.local", "admin123");
  await expect(page).toHaveURL("/");
  return atribuirResponsavelComoLider(cnpj);
}
