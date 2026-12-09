import type { SupabaseClient } from "@supabase/supabase-js";

import {
  adminDoBanco,
  atribuirResponsaveis,
  entrarComoAtor,
  prepararAtores,
  removerAtores,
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
const NUMERO_DA_ALTERACAO_ANEXADA = 2;

let clienteId: string;

beforeAll(async () => {
  await removerClientesDeTeste(CNPJS);
  await prepararAtores();
  clienteId = await criarClienteDeTeste(CNPJ_DO_CLIENTE, "simples_nacional", [
    { numero: 1, data: "2026-01-10" },
  ]);
  await atribuirResponsaveis(clienteId);
});

afterAll(async () => {
  await removerClientesDeTeste(CNPJS);
  await removerAtores();
});

async function chamarRpcDoCliente(supabase: SupabaseClient, funcao: string, setor?: string) {
  const { data, error } = await supabase.rpc(funcao, {
    p_cliente_id: clienteId,
    ...(setor && { p_setor: setor }),
  });
  if (error) throw new Error(`${funcao}: ${error.message}`);
  return data as unknown;
}

async function enxergaOCliente(supabase: SupabaseClient, relacao: "clientes_basico" | "clientes") {
  const { data, error } = await supabase.from(relacao).select("id").eq("id", clienteId);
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
  if (!permitiu(error)) return false;
  await removerClientesDeTeste([CNPJ_DO_NOVO]);
  return true;
}

function permitiu(error: { code: string } | null) {
  if (error) expect(error.code).toBe(SEM_PERMISSAO);
  return !error;
}

async function editaCadastroOperacional(supabase: SupabaseClient) {
  const mes = await supabase.rpc("mes_corrente_sp");
  if (mes.error) throw new Error(`mes_corrente_sp: ${mes.error.message}`);
  const { error } = await supabase.rpc("editar_cadastro_operacional_cliente", {
    p_cliente_id: clienteId,
    p_forma_envio: "email",
    p_documento_obrigatorio: "positivo",
    p_das_status: "pronto",
    p_data_envio_das: null,
    p_observacoes_gerais: "paridade",
    p_contatos: [],
    p_ano_mes: mes.data,
    p_industria: false,
    p_comercio: false,
    p_servico: false,
  });
  return permitiu(error);
}

async function editaCadastroDoRh(supabase: SupabaseClient) {
  const { error } = await supabase.rpc("editar_cadastro_rh_cliente", {
    p_cliente_id: clienteId,
    p_observacoes: "paridade",
  });
  return permitiu(error);
}

async function anexaAlteracao(supabase: SupabaseClient) {
  const { error } = await supabase.rpc("anexar_alteracao_contratual", {
    p_cliente_id: clienteId,
    p_id: crypto.randomUUID(),
    p_numero: NUMERO_DA_ALTERACAO_ANEXADA,
    p_data: "2026-02-10",
    p_caminho: `${clienteId}/alteracoes-contratuais/${NUMERO_DA_ALTERACAO_ANEXADA}-a.pdf`,
  });
  if (!permitiu(error)) return false;
  const remocao = await adminDoBanco()
    .from("cliente_alteracoes_contratuais")
    .delete()
    .eq("cliente_id", clienteId)
    .eq("numero", NUMERO_DA_ALTERACAO_ANEXADA);
  if (remocao.error) throw new Error(`Falha ao remover a alteração: ${remocao.error.message}`);
  return true;
}

async function editaDadosDoCliente(supabase: SupabaseClient) {
  const { error } = await supabase.rpc("editar_dados_do_cliente", {
    p_cliente_id: clienteId,
    p_empresa: "Cliente de Teste Ltda",
    p_cnpj: CNPJ_DO_CLIENTE,
    p_email: null,
    p_lido_empresa: "Cliente de Teste Ltda",
    p_lido_cnpj: CNPJ_DO_CLIENTE,
    p_lido_email: null,
  });
  return permitiu(error);
}

async function defineDestinoDeEnvio(supabase: SupabaseClient, setor: string) {
  const { error } = await supabase.rpc("definir_tipos_de_envio_do_contato", {
    p_cliente_id: clienteId,
    p_contato_id: crypto.randomUUID(),
    p_tipos: [],
  });
  const contatoInexistente = "22023";
  if (error?.code === contatoInexistente) return true;
  if (!error) throw new Error(`A RPC aceitou um contato inexistente no Setor ${setor}`);
  return permitiu(error);
}

type AcaoNoBanco = Exclude<ChaveDeAcesso, "atribuir_responsavel">;

async function oQueOBancoPermite(caso: CasoDeAcesso): Promise<AcaoNoBanco[]> {
  const supabase = await entrarComoAtor(caso);
  const documentos = (await chamarRpcDoCliente(
    supabase,
    "documentos_contratuais_do_cliente",
  )) as unknown[];
  const permitido: Record<AcaoNoBanco, boolean> = {
    ver: await enxergaOCliente(supabase, "clientes_basico"),
    editar_cadastro_operacional: await editaCadastroOperacional(supabase),
    editar_cadastro_rh: await editaCadastroDoRh(supabase),
    gerir_parcelamento_sn:
      (await chamarRpcDoCliente(supabase, "pode_gerir_parcelamento", "simples_nacional")) === true,
    gerir_parcelamento_rh:
      (await chamarRpcDoCliente(supabase, "pode_gerir_parcelamento", "rh")) === true,
    ver_documentos_contratuais: documentos.length > 0,
    definir_destino_de_envio: await defineDestinoDeEnvio(supabase, caso.ator.setor),
    anexar_alteracao_contratual: await anexaAlteracao(supabase),
    editar_dados_do_cliente: await editaDadosDoCliente(supabase),
    criar_cliente: await criaCliente(supabase),
  };
  return (Object.keys(permitido) as AcaoNoBanco[]).filter((acao) => permitido[acao]);
}

describe("paridade da matriz de acesso ao Cliente com o banco", () => {
  it.each(CASOS_DE_ACESSO)("só o Admin lê a tabela clientes direto: $nome", async (caso) => {
    const supabase = await entrarComoAtor(caso);

    expect(await enxergaOCliente(supabase, "clientes")).toBe(caso.ator.papel === "admin");
  });

  it.each(CASOS_DE_ACESSO)("$nome", async (caso) => {
    const esperado = caso.pode.filter((acao) => acao !== "atribuir_responsavel");

    expect((await oQueOBancoPermite(caso)).sort()).toEqual(esperado.sort());
  });
});
