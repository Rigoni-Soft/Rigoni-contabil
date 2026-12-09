import { readFileSync } from "node:fs";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { Client } from "pg";

import {
  adminDoBanco,
  entrarComoAtor,
  prepararAtores,
  removerAtores,
} from "../../../../../test-support/atores-de-acesso";
import { casoDeAcesso } from "../../../../../test-support/casos-de-acesso-ao-cliente";
import {
  criarClienteDeTeste,
  removerClientesDeTeste,
} from "../../../../../test-support/clientes-de-teste";
import { ConsultarDadosDoCliente } from "../../application/use-cases/consultar-dados-do-cliente.use-case";
import { EditarDadosDoCliente } from "../../application/use-cases/editar-dados-do-cliente.use-case";
import { SupabaseClienteQueryGateway } from "../gateways/cliente-query.gateway";
import { SupabaseClienteRepository } from "./cliente.repository";

const CNPJ = "42800001000160";
const CNPJ_NOVO = "42800004000102";
const CNPJ_DO_VIZINHO = "42800003000150";
const CNPJ_VALIDO = "42800002000105";
const CNPJS = [CNPJ, CNPJ_NOVO, CNPJ_DO_VIZINHO, CNPJ_VALIDO];
const DATABASE_URL =
  process.env.SUPABASE_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const MUDOU_DESDE_A_LEITURA = "PT409";
const SEM_PERMISSAO = "42501";

let clienteId: string;
let funcionarioDoAdm: SupabaseClient;
let idDoFuncionario: string;

beforeAll(async () => {
  await removerClientesDeTeste(CNPJS);
  await prepararAtores();
  await criarClienteDeTeste(CNPJ_DO_VIZINHO, "simples_nacional");
  funcionarioDoAdm = await entrarComoAtor(casoDeAcesso("Funcionário do ADM"));
  idDoFuncionario = (await funcionarioDoAdm.auth.getUser()).data.user!.id;
});

beforeEach(async () => {
  await removerClientesDeTeste([CNPJ, CNPJ_NOVO, CNPJ_VALIDO]);
  clienteId = await criarClienteDeTeste(CNPJ, "simples_nacional");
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
  new SupabaseClienteRepository(funcionarioDoAdm, { registrar: () => undefined });

const consulta = () => new SupabaseClienteQueryGateway(funcionarioDoAdm);

const sessaoDoAdm = {
  usuarioAtual: async () => ({
    id: idDoFuncionario,
    papel: "funcionario",
    setor: "administrativo",
  }),
};

const editarCasoDeUso = () =>
  new EditarDadosDoCliente(sessaoDoAdm, consulta(), repositorio(), {
    registrar: async () => undefined,
  });

async function gravado() {
  const r = await consulta().buscarDadosDoCliente(clienteId);
  if (!r.ok || !r.value) throw new Error("Cliente de teste sumiu");
  const { empresa, cnpj, email } = r.value;
  return { empresa, cnpj, email };
}

async function editar(cnpj: string, empresa: string, email: string | null) {
  return editarCasoDeUso().execute({
    clienteId,
    empresa,
    cnpj,
    email: email ?? "",
    lido: await gravado(),
  });
}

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

  it("resposta perdida depois da gravação vira resultado incerto, sem auditar falha", async () => {
    const { data } = await funcionarioDoAdm.auth.getSession();
    const semResposta = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
      {
        auth: { persistSession: false },
        global: {
          fetch: async (entrada, opcoes) => {
            const resposta = await fetch(entrada, opcoes);
            if (String(entrada).includes("/rpc/editar_dados_do_cliente")) {
              throw new TypeError("fetch failed");
            }
            return resposta;
          },
        },
      },
    );
    await semResposta.auth.setSession(data.session!);
    const auditados: unknown[] = [];
    const lido = await gravado();

    const r = await new EditarDadosDoCliente(
      sessaoDoAdm,
      consulta(),
      new SupabaseClienteRepository(semResposta, { registrar: () => undefined }),
      { registrar: async (registro) => void auditados.push(registro) },
    ).execute({ clienteId, ...lido, email: "incerto@cliente.local", lido });

    expect(r).toMatchObject({ ok: false, error: { code: "RESULTADO_INCERTO" } });
    expect(auditados).toEqual([]);
    expect((await gravado()).email).toBe("incerto@cliente.local");
    expect((await editar(lido.cnpj, lido.empresa, lido.email)).ok).toBe(true);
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
    const contato = {
      id: crypto.randomUUID(),
      nome: "Maria Exemplo",
      telefone: "(11) 99999-0000",
    };
    const semeado = await adminDoBanco()
      .from("cliente_contatos")
      .insert({ ...contato, cliente_id: clienteId });
    expect(semeado.error).toBeNull();

    const r = await consulta().buscarDadosDoCliente(clienteId);

    expect(r.ok && r.value).toEqual({
      id: clienteId,
      empresa: "Cliente de Teste Ltda",
      cnpj: CNPJ,
      regime: "simples_nacional",
      email: null,
      contatos: [expect.objectContaining(contato)],
    });
  });

  it("os casos de uso editam e consultam pelo repositório real", async () => {
    const editado = await editar(CNPJ_VALIDO, "  Pelo Caso de Uso Ltda ", "");

    expect(editado.ok).toBe(true);
    const lido = await new ConsultarDadosDoCliente(sessaoDoAdm, consulta()).execute(clienteId);
    expect(lido.ok && lido.value).toMatchObject({
      empresa: "Pelo Caso de Uso Ltda",
      cnpj: CNPJ_VALIDO,
      email: null,
    });
  });

  it("recusa quem editou sobre dados que já mudaram, sem desfazer o que foi gravado", async () => {
    const lidoAntes = await gravado();
    expect((await editar(lidoAntes.cnpj, "Corrigida por A Ltda", null)).ok).toBe(true);
    const antes = await mudancas();

    const r = await editarCasoDeUso().execute({
      clienteId,
      empresa: lidoAntes.empresa,
      cnpj: lidoAntes.cnpj,
      email: "b@cliente.local",
      lido: lidoAntes,
    });

    expect(r).toMatchObject({ ok: false, error: { code: "CONFLICT" } });
    expect(await gravado()).toMatchObject({ empresa: "Corrigida por A Ltda", email: null });
    expect(await mudancas()).toEqual(antes);
  });

  it("duas edições simultâneas da mesma leitura: a segunda espera a trava e é recusada", async () => {
    const lido = await gravado();
    const [a, b] = [
      new Client({ connectionString: DATABASE_URL }),
      new Client({ connectionString: DATABASE_URL }),
    ];
    await Promise.all([a.connect(), b.connect()]);
    const editarNaConexao = (conexao: Client, empresa: string) =>
      conexao.query("select public.editar_dados_do_cliente($1, $2, $3, $4, $5, $3, $4)", [
        clienteId,
        empresa,
        lido.cnpj,
        lido.email,
        lido.empresa,
      ]);
    try {
      for (const conexao of [a, b]) {
        await conexao.query("begin");
        await conexao.query("select set_config('request.jwt.claims', $1, true)", [
          JSON.stringify({ sub: idDoFuncionario, role: "authenticated" }),
        ]);
      }
      await editarNaConexao(a, "Conexão A Ltda");
      const segunda = editarNaConexao(b, "Conexão B Ltda").then(
        () => "gravou",
        (erro: { code: string }) => erro.code,
      );
      await new Promise((resolver) => setTimeout(resolver, 300));
      await a.query("commit");

      expect(await segunda).toBe(MUDOU_DESDE_A_LEITURA);
    } finally {
      await b.query("rollback");
      await Promise.all([a.end(), b.end()]);
    }
    expect((await gravado()).empresa).toBe("Conexão A Ltda");
  });

  it.each([
    ["de outro Cliente", () => `${crypto.randomUUID()}/alteracoes-contratuais/1-a.pdf`],
    ["fora da pasta das alterações", () => `${clienteId}/contrato-social/c.pdf`],
    ["com subpasta", () => `${clienteId}/alteracoes-contratuais/../1-a.pdf`],
    [
      "com barra invertida",
      () => `${clienteId}/alteracoes-contratuais/..\\..\\${crypto.randomUUID()}\\contrato.pdf`,
    ],
  ])("o banco recusa anexar arquivo %s, pela RPC e pela tabela", async (_caso, caminho) => {
    const linha = { id: crypto.randomUUID(), numero: 7, data: "2026-03-01" };

    const pelaRpc = await funcionarioDoAdm.rpc("anexar_alteracao_contratual", {
      p_cliente_id: clienteId,
      p_id: linha.id,
      p_numero: linha.numero,
      p_data: linha.data,
      p_caminho: caminho(),
    });
    const pelaTabela = await funcionarioDoAdm
      .from("cliente_alteracoes_contratuais")
      .insert({ ...linha, cliente_id: clienteId, arquivo_caminho: caminho() });

    expect(pelaRpc.error?.code).toBe("23514");
    expect(pelaTabela.error?.code).toBe("23514");
  });

  it("a limpeza guarda a cópia, tira o Responsável do ADM e do Societário, audita e redireciona", async () => {
    const banco = adminDoBanco();
    const conexao = new Client({ connectionString: DATABASE_URL });
    await conexao.connect();
    const atendimento = crypto.randomUUID();
    const idDe = async (caso: string) =>
      (await (await entrarComoAtor(casoDeAcesso(caso))).auth.getUser()).data.user!.id;
    const doSocietario = await idDe("Funcionário do Societário");
    const doSn = await idDe("Funcionário do SN não Responsável");
    try {
      const atribuicao = await banco.from("cliente_responsaveis").insert([
        { cliente_id: clienteId, setor: "administrativo", responsavel_id: idDoFuncionario },
        { cliente_id: clienteId, setor: "societario", responsavel_id: doSocietario },
        { cliente_id: clienteId, setor: "simples_nacional", responsavel_id: doSn },
      ]);
      expect(atribuicao.error).toBeNull();
      const espera = await banco.from("atendimentos").insert({
        id: atendimento,
        telefone: "61955512345",
        chave_telefone: "61955512345",
        cliente_id: clienteId,
        setor: "societario",
        fila_desde: new Date().toISOString(),
        fila_funcionario_id: doSocietario,
      });
      expect(espera.error).toBeNull();

      const { cnpj } = await gravado();
      const migration = readFileSync(
        "supabase/migrations/20261208120000_remove_responsaveis_do_adm_e_societario.sql",
        "utf8",
      );

      await conexao.query("begin");
      await conexao.query(migration.replace(/^(BEGIN|COMMIT);\s*$/gm, ""));
      const linhas = async (sql: string, valores: string[]) =>
        (await conexao.query(sql, valores)).rows;

      expect(
        await linhas("select setor from public.cliente_responsaveis where cliente_id = $1", [
          clienteId,
        ]),
      ).toEqual([{ setor: "simples_nacional" }]);
      expect(
        await linhas(
          "select setor, responsavel_id from public.cliente_responsaveis_removidos where cliente_id = $1 order by setor",
          [clienteId],
        ),
      ).toEqual([
        { setor: "administrativo", responsavel_id: idDoFuncionario },
        { setor: "societario", responsavel_id: doSocietario },
      ]);
      const [dirigida] = await linhas(
        "select fila_funcionario_id from public.atendimentos where id = $1",
        [atendimento],
      );
      expect(dirigida.fila_funcionario_id).not.toBe(doSocietario);
      expect(
        await linhas(
          "select setor from public.registros_auditoria where alvo = $1 and acao = 'cliente.remover-responsavel' order by setor",
          [cnpj],
        ),
      ).toEqual([{ setor: "administrativo" }, { setor: "societario" }]);

      await conexao.query("rollback");
      const depois = await banco
        .from("cliente_responsaveis")
        .select("setor")
        .eq("cliente_id", clienteId);
      expect(depois.data).toHaveLength(3);
    } finally {
      await conexao.end();
      await banco.from("atendimentos").delete().eq("id", atendimento);
      await banco.from("cliente_responsaveis").delete().eq("cliente_id", clienteId);
    }
  });

  it.each<[string, () => Record<string, string>]>([
    ["mudancas_de_cadastro", () => ({ cliente_id: clienteId, campo: "empresa", valor_novo: "x" })],
    [
      "cliente_responsaveis_removidos",
      () => ({ cliente_id: clienteId, setor: "societario", responsavel_id: idDoFuncionario }),
    ],
  ])("a sessão não lê nem escreve em %s", async (tabela, linha) => {
    const anonimo = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
      { auth: { persistSession: false } },
    );

    for (const sessao of [anonimo, funcionarioDoAdm]) {
      const respostas = [
        await sessao.from(tabela).select("cliente_id").eq("cliente_id", clienteId),
        await sessao.from(tabela).insert(linha()),
        await sessao.from(tabela).update(linha()).eq("cliente_id", clienteId),
        await sessao.from(tabela).delete().eq("cliente_id", clienteId),
      ];

      expect(respostas.map(({ error }) => error?.code)).toEqual(Array(4).fill(SEM_PERMISSAO));
    }
  });
});
