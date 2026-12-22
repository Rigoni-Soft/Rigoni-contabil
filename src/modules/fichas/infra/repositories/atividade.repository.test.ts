import { createClient } from "@supabase/supabase-js";

import { Buscar } from "@/modules/busca/application/use-cases/buscar.use-case";
import { Ficha } from "@/modules/fichas/domain/entities/ficha.entity";
import { SupabaseAtividadesFonteDeBusca } from "@/modules/fichas/infra/gateways/supabase-atividades-fonte-de-busca.gateway";
import { SupabaseFichasFonteDeBusca } from "@/modules/fichas/infra/gateways/supabase-fichas-fonte-de-busca.gateway";
import { SupabaseAtividadeRepository } from "@/modules/fichas/infra/repositories/atividade.repository";
import { SupabaseFichaRepository } from "@/modules/fichas/infra/repositories/ficha.repository";

import { URL_LOCAL } from "../../../../../test-support/admin-supabase-local";
import {
  adminDoBanco,
  entrarComoAtor,
  prepararAtores,
  removerAtores,
} from "../../../../../test-support/atores-de-acesso";
import {
  CASOS_DA_FICHA,
  type CasoDaFicha,
} from "../../../../../test-support/casos-de-acesso-da-ficha";

const ator = (nome: string): CasoDaFicha => {
  const caso = CASOS_DA_FICHA.find((item) => item.nome === nome);
  if (!caso) throw new Error(`Caso desconhecido: ${nome}`);
  return caso;
};

const marca = crypto.randomUUID().replaceAll("-", "").slice(0, 10);
const NOME_DA_EMPRESA = `Padaria Pão Quente ${marca} Ltda`;
const CNAE_DE_TESTE = "9999999";
const idsDeFicha: string[] = [];

async function buscarAtividades(nome: string, termo: string) {
  const supabase = await entrarComoAtor(ator(nome));
  const resultado = await new Buscar([new SupabaseAtividadesFonteDeBusca(supabase)]).execute(termo);
  if (!resultado.ok) throw new Error(resultado.error.message);
  return resultado.value.flatMap((grupo) => grupo.itens);
}

async function buscarFichas(nome: string, termo: string) {
  const supabase = await entrarComoAtor(ator(nome));
  const resultado = await new Buscar([new SupabaseFichasFonteDeBusca(supabase)]).execute(termo);
  if (!resultado.ok) throw new Error(resultado.error.message);
  return resultado.value.flatMap((grupo) => grupo.itens);
}

beforeAll(async () => {
  await prepararAtores(CASOS_DA_FICHA);
  const id = crypto.randomUUID();
  idsDeFicha.push(id);
  const ficha = Ficha.builder().comId(id).comTipo("abertura").comCriadaPor("qualquer").build();
  if (!ficha.ok) throw new Error(ficha.error.message);
  const repositorio = new SupabaseFichaRepository(await entrarComoAtor(ator("Líder do ADM")));
  const criada = await repositorio.criar(ficha.value);
  if (!criada.ok) throw new Error(criada.error.message);
  await repositorio.salvarPasso(id, "empresa", {
    razaoSocial: [NOME_DA_EMPRESA],
    nomeFantasia: `Pão Quente ${marca}`,
  });
});

afterAll(async () => {
  const admin = adminDoBanco();
  await admin.from("atividades_cnae").delete().eq("cnae", CNAE_DE_TESTE);
  await admin.from("fichas").delete().in("id", idsDeFicha);
  await admin.from("registros_auditoria").delete().in("alvo", idsDeFicha);
  await removerAtores(CASOS_DA_FICHA);
});

describe("carga da tabela de atividades (integração)", () => {
  it("tem os 1.332 CNAEs da base do autor", async () => {
    const { count, error } = await adminDoBanco()
      .from("atividades_cnae")
      .select("cnae", { count: "exact", head: true })
      .neq("cnae", CNAE_DE_TESTE);

    expect(error).toBeNull();
    expect(count).toBe(1332);
  });

  it("aplica as 2 descrições do IBGE", async () => {
    const { data } = await adminDoBanco()
      .from("atividades_cnae")
      .select("cnae, descricao")
      .in("cnae", ["6435202", "8599603"])
      .order("cnae");

    expect(data).toEqual([
      { cnae: "6435202", descricao: "Associações de poupança e empréstimo" },
      { cnae: "8599603", descricao: "Treinamento em informática" },
    ]);
  });

  it("marca os 13 CNAEs do Anexo VI como vedados, sem anexo", async () => {
    const anexoVi = [
      "4922102",
      "6911702",
      "6912500",
      "8299704",
      "8550301",
      "9411100",
      "9412001",
      "9412099",
      "9430800",
      "9491000",
      "9492800",
      "9493600",
      "9499500",
    ];
    const { data } = await adminDoBanco()
      .from("atividades_cnae")
      .select("cnae, regime_possivel, anexos, elegivel_fator_r")
      .in("cnae", anexoVi);

    expect(data).toHaveLength(13);
    for (const linha of data ?? []) {
      expect(linha).toMatchObject({
        regime_possivel: "fora_do_simples",
        anexos: [],
        elegivel_fator_r: false,
      });
    }
  });

  it("guarda anexos III e V para o que é elegível ao Fator R", async () => {
    const { data } = await adminDoBanco()
      .from("atividades_cnae")
      .select("regime_possivel, anexos, elegivel_fator_r")
      .eq("cnae", "8630504")
      .single();

    expect(data).toEqual({
      regime_possivel: "simples_nacional",
      anexos: ["III", "V"],
      elegivel_fator_r: true,
    });
  });
});

describe("grants e escrita da tabela de atividades (integração)", () => {
  it("anon não lê nada", async () => {
    const anon = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? URL_LOCAL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
      { auth: { persistSession: false } },
    );

    const { data, error } = await anon.from("atividades_cnae").select("cnae").limit(1);

    expect(error !== null || data?.length === 0).toBe(true);
  });

  it("quem está logado lê, mesmo de outro Setor", async () => {
    const repositorio = new SupabaseAtividadeRepository(
      await entrarComoAtor(ator("Funcionário do SN Responsável")),
    );

    const lida = await repositorio.buscarPorCnae("8630504");

    expect(lida.ok && lida.value).toEqual({
      cnae: "8630504",
      descricao: "Atividade odontológica",
      regimePossivel: "simples_nacional",
      anexos: ["III", "V"],
      elegivelFatorR: true,
    });
  });

  it("só o Líder do Societário escreve", async () => {
    const nova = {
      cnae: CNAE_DE_TESTE,
      descricao: "Atividade de teste",
      regime_possivel: "simples_nacional",
      anexos: ["III"],
    };
    const casos = [
      ["Líder do Societário", true],
      ["Funcionário do Societário", false],
      ["Líder do ADM", false],
      ["Admin", false],
      ["Líder do SN", false],
    ] as const;

    for (const [nome, escreve] of casos) {
      await adminDoBanco().from("atividades_cnae").delete().eq("cnae", CNAE_DE_TESTE);
      const supabase = await entrarComoAtor(ator(nome));
      const { data, error } = await supabase.from("atividades_cnae").insert(nova).select();
      expect({ nome, escreveu: error === null && (data?.length ?? 0) === 1 }).toEqual({
        nome,
        escreveu: escreve,
      });
    }
  });

  it("o Líder do Societário também corrige e apaga; o Funcionário não", async () => {
    await adminDoBanco()
      .from("atividades_cnae")
      .upsert({
        cnae: CNAE_DE_TESTE,
        descricao: "Antes",
        regime_possivel: "simples_nacional",
        anexos: ["III"],
      });
    const funcionario = await entrarComoAtor(ator("Funcionário do Societário"));
    const lider = await entrarComoAtor(ator("Líder do Societário"));

    const negada = await funcionario
      .from("atividades_cnae")
      .update({ descricao: "Depois" })
      .eq("cnae", CNAE_DE_TESTE)
      .select();
    const feita = await lider
      .from("atividades_cnae")
      .update({ descricao: "Depois" })
      .eq("cnae", CNAE_DE_TESTE)
      .select();
    const apagadaPeloFuncionario = await funcionario
      .from("atividades_cnae")
      .delete()
      .eq("cnae", CNAE_DE_TESTE)
      .select();
    const apagadaPeloLider = await lider
      .from("atividades_cnae")
      .delete()
      .eq("cnae", CNAE_DE_TESTE)
      .select();

    expect(negada.data).toEqual([]);
    expect(feita.data).toHaveLength(1);
    expect(apagadaPeloFuncionario.data).toEqual([]);
    expect(apagadaPeloLider.data).toHaveLength(1);
  });
});

describe('fonte de busca "atividade" (integração)', () => {
  it("acha por várias palavras, sem acento nem caixa", async () => {
    const itens = await buscarAtividades("Líder do ADM", "ODONTOLOGICA atividade");

    expect(itens.map((item) => item.id)).toContain("8630504");
    expect(itens.find((item) => item.id === "8630504")).toEqual({
      id: "8630504",
      titulo: "Atividade odontológica",
      subtitulo: "8630-5/04",
      dados: { regime: "simples_nacional", anexos: "III,V", fatorR: "true" },
    });
  });

  it("acha por código, com ou sem pontuação", async () => {
    const semPontuacao = await buscarAtividades("Líder do ADM", "8630504");
    const comPontuacao = await buscarAtividades("Líder do ADM", "8630-5/04");

    expect(semPontuacao.map((item) => item.id)).toEqual(["8630504"]);
    expect(comPontuacao.map((item) => item.id)).toEqual(["8630504"]);
  });

  it("acha pelas palavras-chave", async () => {
    const itens = await buscarAtividades("Líder do ADM", "padaria panificadora confeitaria");

    expect(itens.map((item) => item.id)).toContain("1091102");
  });

  it("mostra o regime fora do Simples para o vedado", async () => {
    const [item] = await buscarAtividades("Líder do ADM", "9491000");

    expect(item.dados).toMatchObject({ regime: "fora_do_simples", anexos: "" });
  });
});

describe('fonte de busca "ficha" (integração)', () => {
  it("acha a Ficha pelo nome da empresa, sem acento nem caixa", async () => {
    const itens = await buscarFichas("Líder do ADM", `PAO quente ${marca}`);

    expect(itens).toEqual([
      {
        id: idsDeFicha[0],
        titulo: NOME_DA_EMPRESA,
        dados: { tipo: "abertura", estado: "rascunho", verificada: "" },
      },
    ]);
  });

  it("acha pelo nome fantasia", async () => {
    const itens = await buscarFichas("Admin", `fantasia-inexistente ${marca}`);
    const pelaFantasia = await buscarFichas("Admin", `Pão Quente ${marca}`);

    expect(itens).toEqual([]);
    expect(pelaFantasia.map((item) => item.id)).toEqual(idsDeFicha);
  });

  it("só mostra as Fichas que o ator pode ver", async () => {
    const semAcesso = await buscarFichas("Líder do SN", marca);
    const doSocietario = await buscarFichas("Funcionário do Societário", marca);

    expect(semAcesso).toEqual([]);
    expect(doSocietario.map((item) => item.id)).toEqual(idsDeFicha);
  });
});
