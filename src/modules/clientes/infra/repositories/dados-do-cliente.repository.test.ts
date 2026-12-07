import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import {
  adminDoBanco,
  entrarComoAtor,
  prepararAtores,
  removerAtores,
} from "../../../../../test-support/atores-de-acesso";
import { CASOS_DE_ACESSO } from "../../../../../test-support/casos-de-acesso-ao-cliente";
import {
  criarClienteDeTeste,
  removerClientesDeTeste,
} from "../../../../../test-support/clientes-de-teste";
import { ConsultarDadosDoCliente } from "../../application/use-cases/consultar-dados-do-cliente.use-case";
import { EditarDadosDoCliente } from "../../application/use-cases/editar-dados-do-cliente.use-case";
import { SupabaseDadosDoClienteRepository } from "./dados-do-cliente.repository";

const CNPJ = "42800001000174";
const CNPJ_NOVO = "42800002000119";
const CNPJ_DO_VIZINHO = "42800003000163";
const CNPJ_VALIDO = "42800002000105";
const CNPJS = [CNPJ, CNPJ_NOVO, CNPJ_DO_VIZINHO, CNPJ_VALIDO];
const SEM_PERMISSAO = "42501";

let clienteId: string;
let funcionarioDoAdm: SupabaseClient;
let idDoFuncionario: string;

beforeAll(async () => {
  await removerClientesDeTeste(CNPJS);
  await prepararAtores();
  clienteId = await criarClienteDeTeste(CNPJ, "simples_nacional");
  await criarClienteDeTeste(CNPJ_DO_VIZINHO, "simples_nacional");
  funcionarioDoAdm = await entrarComoAtor(
    CASOS_DE_ACESSO.find(({ nome }) => nome === "Funcionário do ADM")!,
  );
  idDoFuncionario = (await funcionarioDoAdm.auth.getUser()).data.user!.id;
});

afterAll(async () => {
  await removerClientesDeTeste(CNPJS);
  await removerAtores();
});

async function mudancas() {
  const { data, error } = await adminDoBanco()
    .from("mudancas_de_cadastro")
    .select("id, campo, valor_anterior, valor_novo, alterado_por")
    .eq("cliente_id", clienteId)
    .order("criado_em")
    .order("campo");
  if (error) throw new Error(error.message);
  return data;
}

async function mudancasDesde(antes: { id: string }[]) {
  const conhecidas = new Set(antes.map(({ id }) => id));
  return (await mudancas())
    .filter(({ id }) => !conhecidas.has(id))
    .map(({ campo, valor_anterior, valor_novo, alterado_por }) => ({
      campo,
      valor_anterior,
      valor_novo,
      alterado_por,
    }));
}

const repositorio = () =>
  new SupabaseDadosDoClienteRepository(funcionarioDoAdm, { registrar: () => undefined });

const sessaoDoAdm = {
  usuarioAtual: async () => ({
    id: idDoFuncionario,
    papel: "funcionario",
    setor: "administrativo",
  }),
};

const editar = (cnpj: string, empresa: string, email: string | null) =>
  repositorio().editar(clienteId, {
    empresa,
    cnpj,
    email,
  });

describe("edição dos dados do Cliente e Mudança de cadastro", () => {
  it("o cadastro do Cliente já deixa o evento do contrato social, sem o caminho", async () => {
    expect(await mudancasDesde([])).toEqual([
      { campo: "contrato_social", valor_anterior: null, valor_novo: "anexado", alterado_por: null },
    ]);
  });

  it("CNPJ de outro Cliente é recusado no campo e não deixa evento", async () => {
    const antes = await mudancas();

    const r = await editar(CNPJ_DO_VIZINHO, "Outra Razão Ltda", null);

    expect(r).toMatchObject({
      ok: false,
      error: { fields: { cnpj: ["CNPJ já cadastrado para outro Cliente."] } },
    });
    expect(await mudancas()).toEqual(antes);
  });

  it("grava um evento por campo alterado, com o antes, o depois e quem, e audita", async () => {
    const antes = await mudancas();

    const r = await editar(CNPJ_NOVO, "Razão Corrigida Ltda", "novo@cliente.local");

    expect(r.ok).toBe(true);
    const por = { alterado_por: idDoFuncionario };
    expect(await mudancasDesde(antes)).toEqual([
      { campo: "cnpj", valor_anterior: CNPJ, valor_novo: CNPJ_NOVO, ...por },
      { campo: "email", valor_anterior: null, valor_novo: "novo@cliente.local", ...por },
      {
        campo: "empresa",
        valor_anterior: "Cliente de Teste Ltda",
        valor_novo: "Razão Corrigida Ltda",
        ...por,
      },
    ]);
    const auditoria = await adminDoBanco()
      .from("registros_auditoria")
      .select("ator, acao, resultado")
      .eq("alvo", CNPJ_NOVO)
      .eq("acao", "cliente.editar-dados");
    expect(auditoria.data).toEqual([
      { ator: idDoFuncionario, acao: "cliente.editar-dados", resultado: "sucesso" },
    ]);
  });

  it("anexar e remover alteração contratual deixam evento com o número", async () => {
    const antes = await mudancas();
    const id = crypto.randomUUID();
    const anexo = await funcionarioDoAdm.rpc("anexar_alteracao_contratual", {
      p_cliente_id: clienteId,
      p_id: id,
      p_numero: 3,
      p_data: "2026-03-01",
      p_caminho: `${clienteId}/alteracoes-contratuais/3-a.pdf`,
    });
    expect(anexo.error).toBeNull();
    const remocao = await adminDoBanco()
      .from("cliente_alteracoes_contratuais")
      .delete()
      .eq("id", id);
    expect(remocao.error).toBeNull();

    expect(await mudancasDesde(antes)).toEqual([
      {
        campo: "alteracao_contratual",
        valor_anterior: null,
        valor_novo: "3",
        alterado_por: idDoFuncionario,
      },
      { campo: "alteracao_contratual", valor_anterior: "3", valor_novo: null, alterado_por: null },
    ]);
  });

  it("lê os dados com os Contatos, sem o caminho do contrato social", async () => {
    const r = await repositorio().buscar(clienteId);

    expect(r.ok && r.value).toEqual({
      id: clienteId,
      empresa: "Razão Corrigida Ltda",
      cnpj: CNPJ_NOVO,
      regime: "simples_nacional",
      email: "novo@cliente.local",
      contatos: [],
    });
  });

  it("os casos de uso editam e consultam pelo repositório real", async () => {
    const editado = await new EditarDadosDoCliente(sessaoDoAdm, repositorio()).execute({
      clienteId,
      empresa: "  Pelo Caso de Uso Ltda ",
      cnpj: CNPJ_VALIDO,
      email: "",
    });

    expect(editado.ok).toBe(true);
    const lido = await new ConsultarDadosDoCliente(sessaoDoAdm, repositorio()).execute(clienteId);
    expect(lido.ok && lido.value).toMatchObject({
      empresa: "Pelo Caso de Uso Ltda",
      cnpj: CNPJ_VALIDO,
      email: null,
    });
  });

  it("ninguém além do banco escreve nos eventos, e só o servidor os lê", async () => {
    const anonimo = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
      { auth: { persistSession: false } },
    );
    const falso = { cliente_id: clienteId, campo: "empresa", valor_novo: "x" };

    for (const sessao of [anonimo, funcionarioDoAdm, adminDoBanco()]) {
      const escrita = await sessao.from("mudancas_de_cadastro").insert(falso);
      expect(escrita.error?.code).toBe(SEM_PERMISSAO);
    }
    for (const sessao of [anonimo, funcionarioDoAdm]) {
      const leitura = await sessao
        .from("mudancas_de_cadastro")
        .select("id")
        .eq("cliente_id", clienteId);
      expect(leitura.error?.code).toBe(SEM_PERMISSAO);
    }
  });
});
