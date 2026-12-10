import type { SupabaseClient } from "@supabase/supabase-js";

import { ACOES_DA_FICHA, type AcaoDaFicha } from "@/shared/kernel/acesso-ao-cliente";

import {
  atribuirResponsaveis,
  entrarComoAtor,
  prepararAtores,
  removerAtores,
} from "../../../../../test-support/atores-de-acesso";
import {
  CASOS_DA_FICHA,
  type CasoDaFicha,
} from "../../../../../test-support/casos-de-acesso-da-ficha";
import {
  criarClienteDeTeste,
  removerClientesDeTeste,
} from "../../../../../test-support/clientes-de-teste";

const CNPJ_DO_CLIENTE = "42600003000104";

let clienteId: string;

beforeAll(async () => {
  await removerClientesDeTeste([CNPJ_DO_CLIENTE]);
  await prepararAtores(CASOS_DA_FICHA);
  clienteId = await criarClienteDeTeste(CNPJ_DO_CLIENTE, "simples_nacional", []);
  await atribuirResponsaveis(clienteId, CASOS_DA_FICHA);
});

afterAll(async () => {
  await removerClientesDeTeste([CNPJ_DO_CLIENTE]);
  await removerAtores(CASOS_DA_FICHA);
});

async function chamar(supabase: SupabaseClient, funcao: string, parametros: object) {
  const { data, error } = await supabase.rpc(funcao, parametros);
  if (error) throw new Error(`${funcao}: ${error.message}`);
  return data === true;
}

async function oQueOBancoPermite(caso: CasoDaFicha, supabase: SupabaseClient) {
  const permitidas: AcaoDaFicha[] = [];
  for (const acao of ACOES_DA_FICHA) {
    const permitida =
      acao === "ver_atividade_do_cliente"
        ? await chamar(supabase, "pode_ver_atividade_do_cliente", { p_cliente_id: clienteId })
        : await chamar(supabase, "pode_acao_da_ficha", {
            p_acao: acao,
            p_delegado: caso.delegado,
          });
    if (permitida) permitidas.push(acao);
  }
  return permitidas;
}

describe("paridade da matriz de acesso à Ficha com o banco", () => {
  it.each(CASOS_DA_FICHA)("$nome", async (caso) => {
    const supabase = await entrarComoAtor(caso);

    expect((await oQueOBancoPermite(caso, supabase)).sort()).toEqual([...caso.pode].sort());
  });

  it("uma ação desconhecida não é permitida a ninguém", async () => {
    const supabase = await entrarComoAtor(CASOS_DA_FICHA[0]);

    expect(await chamar(supabase, "pode_acao_da_ficha", { p_acao: "inventada" })).toBe(false);
  });

  it("anon não executa as funções da política", async () => {
    const { createClient } = await import("@supabase/supabase-js");
    const anon = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
      { auth: { persistSession: false } },
    );

    const { error } = await anon.rpc("pode_acao_da_ficha", { p_acao: "ver_ficha" });

    expect(error?.code).toBe("42501");
  });
});
