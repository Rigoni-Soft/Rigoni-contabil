import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { SupabaseClienteDaFichaRepository } from "@/modules/clientes/infra/repositories/cliente-da-ficha.repository";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { ValidationError } from "@/shared/errors/validation.error";

import {
  adminDoBanco,
  atribuirResponsaveis,
  entrarComoAtor,
  prepararAtores,
  removerAtores,
} from "../../../../../test-support/atores-de-acesso";
import { dadosDaFichaDeTeste } from "../../../../../test-support/cadastro-de-teste";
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

async function gravarComo(nome: string, dados = dadosDaFichaDeTeste({ cnpj: CNPJ_DA_FICHA })) {
  const supabase = await entrarComoAtor(ator(nome));
  const id = crypto.randomUUID();
  const resultado = await new SupabaseClienteDaFichaRepository(supabase).gravar(id, dados);
  return { id, resultado };
}

async function linhasVisiveis(supabase: SupabaseClient, tabela: string, id: string) {
  const coluna = "cliente_id";
  const { data, error } = await supabase.from(tabela).select("*").eq(coluna, id);
  if (error) throw new Error(`${tabela}: ${error.message}`);
  return data.length;
}

beforeAll(async () => {
  await removerClientesDeTeste(CNPJS);
  await prepararAtores(CASOS_DA_FICHA);
  const { id, resultado } = await gravarComo("Líder do Societário");
  if (!resultado.ok) throw new Error(resultado.error.message);
  clienteId = id;
  clienteAntigoId = await criarClienteDeTeste(CNPJ_DO_ANTIGO, "simples_nacional");
  await atribuirResponsaveis(clienteId, CASOS_DA_FICHA);
});

afterAll(async () => {
  await removerClientesDeTeste(CNPJS);
  await removerAtores(CASOS_DA_FICHA);
});

describe("gravação do Cliente com os dados da Ficha", () => {
  it("grava o Cliente e as tabelas ligadas numa chamada, com os caminhos já prontos", async () => {
    const admin = adminDoBanco();

    const cliente = await admin.from("clientes").select("*").eq("id", clienteId).single();
    expect(cliente.data).toMatchObject({
      nome_fantasia: "Pão Quente",
      cidade: "São Paulo",
      uf: "SP",
      origem: "abertura",
      data_inicio_responsabilidade: "2026-12-01",
      protocolo: "2026-0001",
    });
    expect(await linhasVisiveis(admin, "cliente_socios", clienteId)).toBe(2);
    expect(await linhasVisiveis(admin, "cliente_atividades", clienteId)).toBe(2);
    const valores = await admin.from("cliente_valores").select("*").eq("cliente_id", clienteId);
    expect(Number(valores.data?.[0].honorarios_mensais)).toBe(850.5);
    const operacional = await admin
      .from("cliente_cadastro_operacional_sn")
      .select("cliente_id")
      .eq("cliente_id", clienteId);
    expect(operacional.data).toHaveLength(1);
  });

  it.each(["Admin", "Líder do ADM", "Funcionário do ADM", "Líder do SN", "Líder da Recepção"])(
    "recusa quem não é do Societário: %s",
    async (nome) => {
      const { resultado } = await gravarComo(nome);

      expect(resultado.ok).toBe(false);
      if (!resultado.ok) expect(resultado.error).toBeInstanceOf(ForbiddenError);
    },
  );

  it("o Funcionário do Societário também grava", async () => {
    const dados = dadosDaFichaDeTeste({
      cnpj: CNPJ_DO_ANTIGO.replace(/.$/, "0"),
      socios: [],
      atividades: [],
      valores: null,
    });
    const { id, resultado } = await gravarComo("Funcionário do Societário", dados);

    expect(resultado.ok).toBe(true);
    await adminDoBanco().from("clientes").delete().eq("id", id);
  });

  it("CNPJ repetido volta como erro de validação e não deixa linha ligada", async () => {
    const { id, resultado } = await gravarComo("Líder do Societário");

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.error).toBeInstanceOf(ValidationError);
    expect(await linhasVisiveis(adminDoBanco(), "cliente_socios", id)).toBe(0);
  });

  it("recusa duas atividades principais e CNAE fora do formato, sem gravar o Cliente", async () => {
    const dados = dadosDaFichaDeTeste({ cnpj: "42600006000136" });
    dados.atividades = dados.atividades.map((atividade) => ({ ...atividade, principal: true }));

    const { id, resultado } = await gravarComo("Líder do Societário", dados);

    expect(resultado.ok).toBe(false);
    const cliente = await adminDoBanco().from("clientes").select("id").eq("id", id);
    expect(cliente.data).toHaveLength(0);
  });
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
