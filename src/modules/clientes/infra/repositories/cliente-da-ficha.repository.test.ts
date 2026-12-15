import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import {
  adminDoBanco,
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

const CNPJ_DA_FICHA = "42600004000146";
const CNPJ_DO_ANTIGO = "42600005000191";
const CNPJS = [CNPJ_DA_FICHA, CNPJ_DO_ANTIGO];
const TABELAS_LIGADAS = ["cliente_socios", "cliente_atividades", "cliente_valores"] as const;

const ator = (nome: string): CasoDaFicha => {
  const caso = CASOS_DA_FICHA.find((item) => item.nome === nome);
  if (!caso) throw new Error(`Caso desconhecido: ${nome}`);
  return caso;
};

let clienteId: string;
let clienteAntigoId: string;

async function exigir(gravacao: PromiseLike<{ error: { message: string } | null }>) {
  const { error } = await gravacao;
  if (error) throw new Error(error.message);
}

async function linhasVisiveis(supabase: SupabaseClient, tabela: string, id: string) {
  const coluna = "cliente_id";
  const { data, error } = await supabase.from(tabela).select("*").eq(coluna, id);
  if (error) throw new Error(`${tabela}: ${error.message}`);
  return data.length;
}

async function clienteComDadosDaFicha(cnpj: string) {
  const admin = adminDoBanco();
  const id = crypto.randomUUID();
  await exigir(
    admin.from("clientes").insert({ id, empresa: "Padaria Pão Quente Ltda", cnpj, regime: "mei" }),
  );
  await exigir(
    admin.from("cliente_socios").insert(
      ["pf", "pj"].map((tipo) => ({
        id: crypto.randomUUID(),
        cliente_id: id,
        tipo,
        nome: `Sócio ${tipo}`,
      })),
    ),
  );
  await exigir(
    admin.from("cliente_atividades").insert(
      ["1091102", "4721102"].map((cnae) => ({
        id: crypto.randomUUID(),
        cliente_id: id,
        cnae,
        descricao: "Padaria",
      })),
    ),
  );
  await exigir(admin.from("cliente_valores").insert({ cliente_id: id, honorarios_mensais: 850 }));
  return id;
}

beforeAll(async () => {
  await removerClientesDeTeste(CNPJS);
  await prepararAtores(CASOS_DA_FICHA);
  clienteId = await clienteComDadosDaFicha(CNPJ_DA_FICHA);
  clienteAntigoId = await criarClienteDeTeste(CNPJ_DO_ANTIGO, "simples_nacional");
  await atribuirResponsaveis(clienteId, CASOS_DA_FICHA);
});

afterAll(async () => {
  await removerClientesDeTeste(CNPJS);
  await removerAtores(CASOS_DA_FICHA);
});

describe("leitura pela política (RLS)", () => {
  const LEEM_VALORES = ["Admin", "Líder do ADM", "Funcionário do ADM"];
  const NAO_LEEM_VALORES = [
    "Líder do Societário",
    "Funcionário do Societário",
    "Líder do SN",
    "Funcionário do SN Responsável",
    "Líder do Tributário",
    "Líder da Recepção",
  ];
  const LEEM_ATIVIDADE = [
    "Admin",
    "Líder do ADM",
    "Funcionário do ADM",
    "Líder do Societário",
    "Funcionário do Societário",
    "Líder do SN",
    "Funcionário do SN Responsável",
    "Líder do Tributário",
    "Funcionário do Tributário Responsável",
  ];
  const NAO_LEEM_ATIVIDADE = [
    "Funcionário do SN não Responsável",
    "Funcionário do Tributário não Responsável",
    "Líder do RH",
    "Líder da Recepção",
    "Funcionário da Recepção Responsável",
  ];
  const LEEM_SOCIOS = [
    "Admin",
    "Líder do ADM",
    "Funcionário do ADM",
    "Líder do Societário",
    "Funcionário do Societário",
  ];

  const leitura = async (nome: string, tabela: string) =>
    linhasVisiveis(await entrarComoAtor(ator(nome)), tabela, clienteId);

  it.each(LEEM_VALORES)("valores visíveis a %s", async (nome) => {
    expect(await leitura(nome, "cliente_valores")).toBe(1);
  });

  it.each(NAO_LEEM_VALORES)("valores invisíveis a %s", async (nome) => {
    expect(await leitura(nome, "cliente_valores")).toBe(0);
  });

  it.each(LEEM_ATIVIDADE)("atividade legível por %s", async (nome) => {
    expect(await leitura(nome, "cliente_atividades")).toBe(2);
  });

  it.each(NAO_LEEM_ATIVIDADE)("atividade invisível a %s", async (nome) => {
    expect(await leitura(nome, "cliente_atividades")).toBe(0);
  });

  it.each(LEEM_SOCIOS)("sócios visíveis a %s", async (nome) => {
    expect(await leitura(nome, "cliente_socios")).toBe(2);
  });

  it.each(["Líder do SN", "Líder do Tributário", "Líder do RH", "Líder da Recepção"])(
    "sócios invisíveis a %s",
    async (nome) => {
      expect(await leitura(nome, "cliente_socios")).toBe(0);
    },
  );

  it.each(TABELAS_LIGADAS)("anon não lê %s", async (tabela) => {
    const anon = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
      { auth: { persistSession: false } },
    );

    const { data, error } = await anon.from(tabela).select("*").eq("cliente_id", clienteId);

    expect(error?.code === "42501" || data?.length === 0).toBe(true);
  });

  it.each(TABELAS_LIGADAS)("ninguém escreve em %s pela Data API", async (tabela) => {
    const supabase = await entrarComoAtor(ator("Admin"));

    const { error } = await supabase.from(tabela).delete().eq("cliente_id", clienteId);

    expect(error?.code).toBe("42501");
  });
});

describe("Clientes já cadastrados", () => {
  it("seguem intactos: campos novos nulos e nenhuma linha ligada", async () => {
    const admin = adminDoBanco();

    const cliente = await admin.from("clientes").select("*").eq("id", clienteAntigoId).single();

    expect(cliente.data).toMatchObject({
      nome_fantasia: null,
      cep: null,
      origem: null,
      data_inicio_responsabilidade: null,
      data_fim_responsabilidade: null,
      protocolo: null,
    });
    for (const tabela of TABELAS_LIGADAS) {
      expect(await linhasVisiveis(admin, tabela, clienteAntigoId)).toBe(0);
    }
  });
});
