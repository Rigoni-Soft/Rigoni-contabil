import { createClient } from "@supabase/supabase-js";

import { Ficha } from "@/modules/fichas/domain/entities/ficha.entity";
import { SupabaseFichaRepository } from "@/modules/fichas/infra/repositories/ficha.repository";
import { ConflictError } from "@/shared/errors/conflict.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { ValidationError } from "@/shared/errors/validation.error";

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
import { EMPRESA_COMPLETA } from "../../../../../test-support/fichas-falsas";

const ator = (nome: string): CasoDaFicha => {
  const caso = CASOS_DA_FICHA.find((item) => item.nome === nome);
  if (!caso) throw new Error(`Caso desconhecido: ${nome}`);
  return caso;
};

const repositorioDe = async (nome: string) =>
  new SupabaseFichaRepository(await entrarComoAtor(ator(nome)));

const idsCriados: string[] = [];

async function criarFichaComo(nome: string) {
  const id = crypto.randomUUID();
  idsCriados.push(id);
  const ficha = Ficha.builder().comId(id).comTipo("abertura").comCriadaPor("qualquer").build();
  if (!ficha.ok) throw new Error(ficha.error.message);
  const criada = await (await repositorioDe(nome)).criar(ficha.value);
  return { id, criada };
}

let fichaId: string;

beforeAll(async () => {
  await prepararAtores(CASOS_DA_FICHA);
  const { id, criada } = await criarFichaComo("Líder do ADM");
  if (!criada.ok) throw new Error(criada.error.message);
  fichaId = id;
  const adm = await repositorioDe("Líder do ADM");
  await adm.salvarPasso(fichaId, "empresa", EMPRESA_COMPLETA);
  await adm.salvarPasso(fichaId, "valores", { honorariosMensais: 850 });
});

afterAll(async () => {
  const admin = adminDoBanco();
  await admin.from("fichas").delete().in("id", idsCriados);
  await admin.from("registros_auditoria").delete().in("alvo", idsCriados);
  await removerAtores(CASOS_DA_FICHA);
});

describe("criar, salvar passo e enviar", () => {
  it("o ADM cria a Ficha em rascunho e a lê de volta com os passos", async () => {
    const lida = await (await repositorioDe("Líder do ADM")).buscarPorId(fichaId);

    expect(lida.ok && lida.value?.estado.valor).toBe("rascunho");
    expect(lida.ok && lida.value?.passos.empresa).toEqual(EMPRESA_COMPLETA);
  });

  it("o rascunho não exige nada: salvar um passo vazio funciona", async () => {
    const { id } = await criarFichaComo("Admin");
    const admin = await repositorioDe("Admin");

    const salvo = await admin.salvarPasso(id, "endereco", {});

    expect(salvo.ok).toBe(true);
  });

  it("enviar sem os mínimos é recusado pelo banco", async () => {
    const { id } = await criarFichaComo("Admin");

    const enviada = await (await repositorioDe("Admin")).enviar(id);

    expect(!enviada.ok && enviada.error).toBeInstanceOf(ValidationError);
  });

  it.each([
    ["nome só de espaços", { razaoSocial: ["   "] }],
    ["data só de espaços", { data: "  " }],
    ["Regime fora da lista", { regime: "outro" }],
  ])("enviar com %s é recusado pelo banco", async (_nome, parcial) => {
    const { id } = await criarFichaComo("Admin");
    const admin = await repositorioDe("Admin");
    await admin.salvarPasso(id, "empresa", { ...EMPRESA_COMPLETA, ...parcial });

    const enviada = await admin.enviar(id);

    expect(!enviada.ok && enviada.error).toBeInstanceOf(ValidationError);
  });

  it("enviar com os mínimos muda o estado e registra a linha do tempo e a auditoria", async () => {
    const { id } = await criarFichaComo("Admin");
    const admin = await repositorioDe("Admin");
    await admin.salvarPasso(id, "empresa", EMPRESA_COMPLETA);

    const enviada = await admin.enviar(id);
    const lida = await admin.buscarPorId(id);
    const linhaDoTempo = await admin.linhaDoTempo(id);

    expect(enviada.ok).toBe(true);
    expect(lida.ok && lida.value?.estado.valor).toBe("em_complemento_do_adm");
    expect(linhaDoTempo.ok && linhaDoTempo.value.map((evento) => evento.evento)).toEqual([
      "criada",
      "enviada_ao_adm",
    ]);
    expect(linhaDoTempo.ok && linhaDoTempo.value[0].atorNome).toBe("Admin de Teste");
    const auditoria = await adminDoBanco()
      .from("registros_auditoria")
      .select("acao, resultado")
      .eq("alvo", id)
      .order("criado_em");
    expect(auditoria.data?.map((linha) => linha.acao)).toEqual([
      "ficha.criada",
      "ficha.enviada_ao_adm",
    ]);
  });

  it("depois de enviada para confirmar não aceita passo nem novo envio", async () => {
    const { id } = await criarFichaComo("Líder do ADM");
    const adm = await repositorioDe("Líder do ADM");
    await adm.salvarPasso(id, "empresa", EMPRESA_COMPLETA);
    await adm.enviar(id);

    const passo = await adm.salvarPasso(id, "endereco", {});
    const reenvio = await adm.enviar(id);

    expect(!passo.ok && passo.error).toBeInstanceOf(ConflictError);
    expect(!reenvio.ok && reenvio.error).toBeInstanceOf(ConflictError);
  });

  it("Ficha inexistente volta como não encontrada", async () => {
    const salvo = await (
      await repositorioDe("Admin")
    ).salvarPasso(crypto.randomUUID(), "empresa", {});

    expect(!salvo.ok && salvo.error).toBeInstanceOf(NotFoundError);
  });
});

describe("quem pode o quê no banco", () => {
  it.each(["Funcionário do Societário", "Líder do SN", "Líder da Recepção", "Líder do Tributário"])(
    "%s não cria Formulário de abertura",
    async (nome) => {
      const { criada } = await criarFichaComo(nome);

      expect(!criada.ok && criada.error).toBeInstanceOf(ForbiddenError);
    },
  );

  it("o Societário não preenche o rascunho da abertura", async () => {
    const societario = await repositorioDe("Funcionário do Societário");

    const empresa = await societario.salvarPasso(fichaId, "endereco", { cidade: "Santos" });
    const valores = await societario.salvarPasso(fichaId, "valores", { honorariosMensais: 1 });

    expect(!empresa.ok && empresa.error).toBeInstanceOf(ForbiddenError);
    expect(!valores.ok && valores.error).toBeInstanceOf(ForbiddenError);
  });

  it.each(["Admin", "Líder do ADM", "Funcionário do ADM", "Líder do Societário"])(
    "%s lê a Ficha e a linha do tempo",
    async (nome) => {
      const repositorio = await repositorioDe(nome);

      const lida = await repositorio.buscarPorId(fichaId);
      const linhaDoTempo = await repositorio.linhaDoTempo(fichaId);

      expect(lida.ok && lida.value?.id).toBe(fichaId);
      expect(linhaDoTempo.ok && linhaDoTempo.value.length).toBeGreaterThan(0);
    },
  );

  it("os valores do rascunho só o Admin e o ADM leem", async () => {
    const doAdm = await (await repositorioDe("Líder do ADM")).buscarPorId(fichaId);
    const doSocietario = await (await repositorioDe("Líder do Societário")).buscarPorId(fichaId);

    expect(doAdm.ok && doAdm.value?.passos.valores).toEqual({ honorariosMensais: 850 });
    expect(doSocietario.ok && doSocietario.value?.passos.valores).toBeUndefined();
    expect(doSocietario.ok && doSocietario.value?.passos.empresa).toEqual(EMPRESA_COMPLETA);
  });

  it.each([
    "Líder da Recepção",
    "Funcionário da Recepção Responsável",
    "Líder do SN",
    "Funcionário do SN Responsável",
    "Líder do Tributário",
    "Líder do RH",
  ])("%s não lê Ficha nenhuma", async (nome) => {
    const repositorio = await repositorioDe(nome);

    const lida = await repositorio.buscarPorId(fichaId);
    const lista = await repositorio.listar({});
    const linhaDoTempo = await repositorio.linhaDoTempo(fichaId);

    expect(lida.ok && lida.value).toBeNull();
    expect(lista.ok && lista.value).toEqual([]);
    expect(linhaDoTempo.ok && linhaDoTempo.value).toEqual([]);
  });

  it("a lista filtra por tipo e estado e mostra o nome da empresa", async () => {
    const admin = await repositorioDe("Admin");

    const rascunhos = await admin.listar({ tipo: "abertura", estado: "rascunho" });
    const baixas = await admin.listar({ tipo: "baixa" });

    expect(rascunhos.ok && rascunhos.value.find((item) => item.id === fichaId)?.nome).toBe(
      "Padaria Pão Quente Ltda",
    );
    expect(baixas.ok && baixas.value.some((item) => item.id === fichaId)).toBe(false);
  });

  it("ninguém escreve direto nas tabelas pela Data API", async () => {
    const supabase = await entrarComoAtor(ator("Admin"));

    for (const [tabela, coluna] of [
      ["fichas", "id"],
      ["ficha_passos", "ficha_id"],
      ["ficha_linha_do_tempo", "ficha_id"],
    ]) {
      const { error } = await supabase.from(tabela).delete().eq(coluna, fichaId);
      expect(error?.code).toBe("42501");
    }
    const insercao = await supabase
      .from("fichas")
      .insert({ id: crypto.randomUUID(), tipo: "abertura", criada_por: crypto.randomUUID() });
    expect(insercao.error?.code).toBe("42501");
  });

  it("anon não lê as tabelas nem executa as funções", async () => {
    const anon = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
      { auth: { persistSession: false } },
    );

    for (const tabela of ["fichas", "ficha_passos", "ficha_linha_do_tempo"]) {
      const { data, error } = await anon.from(tabela).select("*");
      expect(error?.code === "42501" || data?.length === 0).toBe(true);
    }
    for (const funcao of ["criar_ficha", "salvar_passo_da_ficha", "enviar_ficha"]) {
      const { error } = await anon.rpc(funcao, {});
      expect(error).not.toBeNull();
    }
  });
});
