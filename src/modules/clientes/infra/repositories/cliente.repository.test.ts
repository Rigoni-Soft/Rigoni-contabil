import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { Cliente } from "@/modules/clientes/domain/entities/cliente.entity";

import { adminDoBanco } from "../../../../../test-support/atores-de-acesso";
import {
  gravarClienteDeTeste,
  removerClientesDeTeste,
} from "../../../../../test-support/clientes-de-teste";
import { SupabaseClienteRepository } from "./cliente.repository";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

async function clienteAutenticado(email: string, senha: string): Promise<SupabaseClient> {
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
  if (error) throw new Error(`Falha ao autenticar ${email}: ${error.message}`);
  return supabase;
}

const comoAdmin = () => clienteAutenticado("admin@rigonicontabil.local", "admin123");

function clienteValido(cnpj: string): Cliente {
  const id = crypto.randomUUID();
  const resultado = Cliente.builder()
    .comId(id)
    .comEmpresa("Padaria Pão Quente Ltda")
    .comCnpj(cnpj)
    .comRegime("simples_nacional")
    .comContratoSocialCaminho(`${crypto.randomUUID()}/contrato-social/doc.pdf`)
    .comAlteracoesContratuais([
      {
        numero: 1,
        data: "2026-02-01",
        arquivoCaminho: `${id}/alteracoes-contratuais/1-doc.pdf`,
      },
    ])
    .build();
  if (!resultado.ok) throw new Error("setup inválido");
  return resultado.value;
}

const CNPJS_DA_SUITE = [
  "00000000E08G12",
  "11222333000181",
  "11444777000161",
  "20045044000145",
  "34028316000103",
  "77700001000173",
  "77700002000118",
] as const;
beforeAll(() => removerClientesDeTeste(CNPJS_DA_SUITE));
afterAll(() => removerClientesDeTeste(CNPJS_DA_SUITE));

describe("SupabaseClienteRepository (integração)", () => {
  it("o mesmo nº vale em Clientes diferentes, mas não no mesmo (S2d)", async () => {
    const admin = await comoAdmin();
    const [a, b] = [clienteValido("77700001000173"), clienteValido("77700002000118")];
    expect((await gravarClienteDeTeste(a)).ok).toBe(true);
    expect((await gravarClienteDeTeste(b)).ok).toBe(true);

    const repetido = await admin.from("cliente_alteracoes_contratuais").insert({
      id: crypto.randomUUID(),
      cliente_id: a.id,
      numero: 1,
      data: "2026-03-01",
      arquivo_caminho: `${a.id}/alteracoes-contratuais/1-outro.pdf`,
    });
    expect(repetido.error?.code).toBe("23505");

    for (const numero of [0, -1]) {
      const invalido = await admin.from("cliente_alteracoes_contratuais").insert({
        id: crypto.randomUUID(),
        cliente_id: a.id,
        numero,
        data: "2026-03-01",
        arquivo_caminho: `${a.id}/alteracoes-contratuais/${numero}.pdf`,
      });
      expect(invalido.error?.code).toBe("23514");
    }
  });

  it("grava o e-mail do Cliente e o Funcionário o lê pela projeção clientes_basico", async () => {
    const admin = await comoAdmin();
    const construido = Cliente.builder()
      .comId(crypto.randomUUID())
      .comEmpresa("Padaria Pão Quente Ltda")
      .comCnpj("34028316000103")
      .comRegime("simples_nacional")
      .comContratoSocialCaminho(null)
      .comEmail("financeiro@padaria.com.br")
      .comAlteracoesContratuais([])
      .build();
    if (!construido.ok) throw new Error("setup inválido");

    const criado = await gravarClienteDeTeste(construido.value);
    expect(criado.ok).toBe(true);

    const { data: linha } = await admin
      .from("clientes")
      .select("email")
      .eq("id", construido.value.id)
      .maybeSingle();
    expect(linha?.email).toBe("financeiro@padaria.com.br");

    const lido = await new SupabaseClienteRepository(admin).buscarPorId(construido.value.id);
    expect(lido.ok && lido.value?.email?.valor).toBe("financeiro@padaria.com.br");
  });

  it("e-mail mal formado é barrado pelo banco", async () => {
    const admin = await comoAdmin();
    const { error } = await adminDoBanco().from("clientes").insert({
      id: crypto.randomUUID(),
      empresa: "Sem Arroba Ltda",
      cnpj: "00000000E08G12",
      regime: "simples_nacional",
      email: "sem-arroba",
    });
    expect(error?.code).toBe("23514");
  });
});
