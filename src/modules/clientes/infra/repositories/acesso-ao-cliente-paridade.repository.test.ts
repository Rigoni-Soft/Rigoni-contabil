/** Paridade da matriz de acesso ao Cliente com o banco (ADR 0026): mesma tabela de casos da spec. */
import type { SupabaseClient } from "@supabase/supabase-js";

import {
  adminDoBanco,
  atribuirComoResponsavel,
  criarAtorForaDoSeed,
  entrarComoAtor,
  removerAtorForaDoSeed,
} from "../../../../../test-support/atores-de-acesso";
import {
  CASOS_DE_ACESSO,
  type CasoDeAcesso,
  type ChaveDeAcesso,
} from "../../../../../test-support/casos-de-acesso-ao-cliente";
import {
  criarClienteDeTeste,
  removerClientesDeTeste,
} from "../../../../../test-support/clientes-de-teste";

const CNPJ_DO_CLIENTE = "42600001000117";
const CNPJ_DO_NOVO = "42600002000161";
const CNPJS = [CNPJ_DO_CLIENTE, CNPJ_DO_NOVO];
const SEM_PERMISSAO = "42501";
const FORA_DO_SEED = CASOS_DE_ACESSO.filter(({ email }) => email.startsWith("teste-"));

let clienteId: string;

beforeAll(async () => {
  await removerClientesDeTeste(CNPJS);
  for (const caso of FORA_DO_SEED) {
    await removerAtorForaDoSeed(caso.email);
    await criarAtorForaDoSeed(caso);
  }
  clienteId = await criarClienteDeTeste(CNPJ_DO_CLIENTE, "simples_nacional", [
    { numero: 1, data: "2026-01-10" },
  ]);
  for (const caso of CASOS_DE_ACESSO.filter(({ responsavel }) => responsavel)) {
    await atribuirComoResponsavel(clienteId, caso);
  }
});

afterAll(async () => {
  await removerClientesDeTeste(CNPJS);
  for (const caso of FORA_DO_SEED) await removerAtorForaDoSeed(caso.email);
});

async function confere(supabase: SupabaseClient, funcao: string, setor?: string) {
  const { data, error } = await supabase.rpc(funcao, {
    p_cliente_id: clienteId,
    ...(setor && { p_setor: setor }),
  });
  if (error) throw new Error(`${funcao}: ${error.message}`);
  return data as unknown;
}

async function veOCliente(supabase: SupabaseClient) {
  const { data, error } = await supabase.from("clientes_basico").select("id").eq("id", clienteId);
  if (error) throw new Error(error.message);
  return data.length === 1;
}

async function criaCliente(supabase: SupabaseClient) {
  const id = crypto.randomUUID();
  const { error } = await supabase.rpc("criar_cliente", {
    p_id: id,
    p_empresa: "Cliente da Paridade Ltda",
    p_cnpj: CNPJ_DO_NOVO,
    p_regime: "simples_nacional",
    p_contrato_social_caminho: `${id}/contrato-social/c.pdf`,
    p_alteracoes: [],
  });
  if (!error) {
    await removerClientesDeTeste([CNPJ_DO_NOVO]);
    return true;
  }
  expect(error.code).toBe(SEM_PERMISSAO);
  return false;
}

async function anexaAlteracao(supabase: SupabaseClient, numero: number) {
  const { error } = await supabase.rpc("anexar_alteracao_contratual", {
    p_cliente_id: clienteId,
    p_id: crypto.randomUUID(),
    p_numero: numero,
    p_data: "2026-02-10",
    p_caminho: `${clienteId}/alteracoes-contratuais/${numero}-a.pdf`,
  });
  if (!error) {
    await adminDoBanco()
      .from("cliente_alteracoes_contratuais")
      .delete()
      .eq("cliente_id", clienteId)
      .eq("numero", numero);
    return true;
  }
  expect(error.code).toBe(SEM_PERMISSAO);
  return false;
}

type AcaoNoBanco = Exclude<ChaveDeAcesso, "atribuir_responsavel">;

async function oQueOBancoPermite(caso: CasoDeAcesso, numero: number): Promise<AcaoNoBanco[]> {
  const supabase = await entrarComoAtor(caso);
  const documentos = (await confere(supabase, "documentos_contratuais_do_cliente")) as unknown[];
  const permitido: Record<AcaoNoBanco, boolean> = {
    ver: await veOCliente(supabase),
    editar_cadastro_operacional:
      (await confere(supabase, "pode_editar_cadastro_operacional")) === true,
    editar_cadastro_rh: (await confere(supabase, "pode_gerir_parcelamento", "rh")) === true,
    gerir_parcelamento_sn:
      (await confere(supabase, "pode_gerir_parcelamento", "simples_nacional")) === true,
    gerir_parcelamento_rh: (await confere(supabase, "pode_gerir_parcelamento", "rh")) === true,
    ver_documentos_contratuais: documentos.length > 0,
    anexar_alteracao_contratual: await anexaAlteracao(supabase, numero),
    criar_cliente: await criaCliente(supabase),
  };
  return (Object.keys(permitido) as AcaoNoBanco[]).filter((acao) => permitido[acao]);
}

describe("paridade da matriz de acesso ao Cliente com o banco", () => {
  it.each(CASOS_DE_ACESSO.map((caso, indice) => ({ ...caso, numero: indice + 2 })))(
    "$nome",
    async (caso) => {
      const esperado = caso.pode.filter((acao) => acao !== "atribuir_responsavel");

      expect((await oQueOBancoPermite(caso, caso.numero)).sort()).toEqual(esperado.sort());
    },
  );
});
