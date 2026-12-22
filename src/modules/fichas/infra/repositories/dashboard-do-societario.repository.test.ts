import { SupabaseDashboardDoSocietarioRepository } from "@/modules/fichas/infra/repositories/dashboard-do-societario.repository";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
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
import {
  criarClienteDeTeste,
  removerClientesDeTeste,
} from "../../../../../test-support/clientes-de-teste";

const CNPJ_DO_CLIENTE = "42600007000216";

const ator = (nome: string): CasoDaFicha => {
  const caso = CASOS_DA_FICHA.find((item) => item.nome === nome);
  if (!caso) throw new Error(`Caso desconhecido: ${nome}`);
  return caso;
};

const dashboardDe = async (nome: string) =>
  new SupabaseDashboardDoSocietarioRepository(await entrarComoAtor(ator(nome)));

const idsCriados: string[] = [];
let clienteId: string;

const diasA = (dias: number) => {
  const dia = new Date(Date.now() + dias * 86_400_000);
  return dia.toISOString().slice(0, 10);
};

async function fichaConfirmada(
  tipo: string,
  empresa: Record<string, unknown>,
  estado = "confirmada",
) {
  const id = crypto.randomUUID();
  idsCriados.push(id);
  const admin = adminDoBanco();
  const adm = await entrarComoAtor(ator("Funcionário do ADM"));
  const criada = await adm.rpc("criar_ficha", { p_id: id, p_tipo: tipo });
  if (criada.error) throw new Error(criada.error.message);
  const passo = await admin
    .from("ficha_passos")
    .insert({ ficha_id: id, passo: "empresa", dados: empresa, atualizado_por: await idDoAdm() });
  if (passo.error) throw new Error(passo.error.message);
  const { error } = await admin
    .from("fichas")
    .update({ estado, verificada_em: estado === "confirmada" ? new Date().toISOString() : null })
    .eq("id", id);
  if (error) throw new Error(error.message);
  return id;
}

const idDoAdm = async () => {
  const { data, error } = await (await entrarComoAtor(ator("Funcionário do ADM"))).auth.getUser();
  if (error) throw new Error(error.message);
  return data.user.id;
};

const contagens = async () => {
  const lidas = await (await dashboardDe("Funcionário do Societário")).contagens();
  if (!lidas.ok) throw lidas.error;
  return lidas.value;
};

const todasEmAberto = async (filtro: "vencidas" | "vencem_em_7_dias" | null = null) => {
  const dashboard = await dashboardDe("Funcionário do Societário");
  const itens = [];
  for (let pagina = 1; ; pagina++) {
    const lida = await dashboard.providenciasEmAberto({ filtro, pagina, limite: 50 });
    if (!lida.ok) throw lida.error;
    itens.push(...lida.value.itens);
    if (lida.value.itens.length === 0 || itens.length >= lida.value.total) return itens;
  }
};

const daEmpresa = async (
  fichaId: string,
  filtro: "vencidas" | "vencem_em_7_dias" | null = null,
) => (await todasEmAberto(filtro)).find((item) => item.fichaId === fichaId);

beforeAll(async () => {
  await removerClientesDeTeste([CNPJ_DO_CLIENTE]);
  await prepararAtores(CASOS_DA_FICHA);
  clienteId = await criarClienteDeTeste(CNPJ_DO_CLIENTE, "lucro_real");
});

afterAll(async () => {
  const admin = adminDoBanco();
  await removerClientesDeTeste([CNPJ_DO_CLIENTE]);
  await admin.from("fichas").delete().in("id", idsCriados);
  await admin.from("registros_auditoria").delete().in("alvo", idsCriados);
  await removerAtores(CASOS_DA_FICHA);
});

describe("contagens do dashboard do Societário", () => {
  it("conta a Ficha confirmada, a providência vencida e a que vence em 7 dias", async () => {
    const antes = await contagens();
    await fichaConfirmada("abertura", {
      razaoSocial: ["Vencida Ltda"],
      regime: "simples_nacional",
      data: diasA(-40),
    });
    await fichaConfirmada("abertura", {
      razaoSocial: ["A Vencer Ltda"],
      regime: "simples_nacional",
      data: diasA(-25),
    });
    await fichaConfirmada("abertura", {
      razaoSocial: ["Folgada Ltda"],
      regime: "simples_nacional",
      data: diasA(-2),
    });
    await fichaConfirmada(
      "abertura",
      { razaoSocial: ["Rascunho Ltda"], regime: "simples_nacional", data: diasA(-40) },
      "rascunho",
    );

    const depois = await contagens();

    expect(depois.fichasParaConcluir - antes.fichasParaConcluir).toBe(3);
    expect(depois.providenciasVencidas - antes.providenciasVencidas).toBe(1);
    expect(depois.vencemEm7Dias - antes.vencemEm7Dias).toBe(1);
  });

  it("a providência cumprida sai da contagem de vencidas", async () => {
    const antes = await contagens();
    const id = await fichaConfirmada("abertura", {
      razaoSocial: ["Cumprida Ltda"],
      regime: "simples_nacional",
      data: diasA(-40),
    });
    const comAFicha = await contagens();
    const marcada = await adminDoBanco()
      .from("ficha_providencias")
      .insert({
        ficha_id: id,
        chave: "codigo_do_simples",
        estado: "feito",
        marcado_por: await idDoAdm(),
      });
    if (marcada.error) throw new Error(marcada.error.message);

    const depois = await contagens();

    expect(comAFicha.providenciasVencidas).toBe(antes.providenciasVencidas + 1);
    expect(depois.providenciasVencidas).toBe(antes.providenciasVencidas);
  });
});

describe("lista de providências em aberto", () => {
  it("traz a Ficha com as providências, o prazo e a marca de vencida", async () => {
    const id = await fichaConfirmada("abertura", {
      razaoSocial: ["Lista Ltda"],
      cnpj: "11222333000181",
      regime: "lucro_presumido",
      data: diasA(-40),
    });

    const item = await daEmpresa(id);

    expect(item).toMatchObject({
      origem: "ficha",
      tipo: "abertura",
      empresa: "Lista Ltda",
      cnpj: "11222333000181",
      vencidas: 1,
    });
    expect(item?.providencias.find((p) => p.chave === "procuracao_da_receita")).toMatchObject({
      obrigatoria: true,
      prazo: diasA(-10),
      vencida: true,
    });
    expect(item?.providencias.some((p) => p.chave === "codigo_do_simples")).toBe(false);
  });

  it("o filtro 'vencidas' só traz as vencidas e a Ficha sem vencida some", async () => {
    const vencida = await fichaConfirmada("abertura", {
      razaoSocial: ["Filtro Vencida"],
      regime: "lucro_presumido",
      data: diasA(-40),
    });
    const folgada = await fichaConfirmada("abertura", {
      razaoSocial: ["Filtro Folgada"],
      regime: "lucro_presumido",
      data: diasA(-1),
    });

    const daVencida = await daEmpresa(vencida, "vencidas");
    const daFolgada = await daEmpresa(folgada, "vencidas");

    expect(daVencida?.providencias.map((p) => p.chave)).toEqual(["procuracao_da_receita"]);
    expect(daFolgada).toBeUndefined();
  });

  it("traz as providências postergadas do Cliente, sem prazo", async () => {
    const inserida = await adminDoBanco().from("cliente_providencias").insert({
      cliente_id: clienteId,
      chave: "bombeiros",
      nome: "Bombeiros",
      estado: "a_fazer",
    });
    if (inserida.error) throw new Error(inserida.error.message);

    const itens = await todasEmAberto();

    expect(itens).toContainEqual(
      expect.objectContaining({
        origem: "cliente",
        clienteId,
        fichaId: null,
        providencias: [
          expect.objectContaining({ chave: "bombeiros", prazo: null, vencida: false }),
        ],
      }),
    );
  });

  it("pagina: o total não muda e a página fora do fim vem vazia", async () => {
    const dashboard = await dashboardDe("Admin");

    const primeira = await dashboard.providenciasEmAberto({ filtro: null, pagina: 1, limite: 1 });
    const alem = await dashboard.providenciasEmAberto({
      filtro: null,
      pagina: 100_000,
      limite: 1,
    });

    expect(primeira.ok && primeira.value.itens).toHaveLength(1);
    expect(alem.ok && alem.value.itens).toEqual([]);
    expect(alem.ok && primeira.ok && alem.value.total).toBe(primeira.ok && primeira.value.total);
  });

  it("recusa a página inválida", async () => {
    const lida = await (
      await dashboardDe("Admin")
    ).providenciasEmAberto({
      filtro: null,
      pagina: 0,
      limite: 10,
    });

    expect(!lida.ok && lida.error).toBeInstanceOf(ValidationError);
  });
});

describe("quem lê", () => {
  it.each(["Admin", "Líder do Societário", "Funcionário do Societário"])("%s lê", async (nome) => {
    const dashboard = await dashboardDe(nome);

    expect((await dashboard.contagens()).ok).toBe(true);
    expect((await dashboard.providenciasEmAberto({ filtro: null, pagina: 1, limite: 5 })).ok).toBe(
      true,
    );
  });

  it.each([
    "Líder do ADM",
    "Funcionário do ADM",
    "Líder do SN",
    "Líder do RH",
    "Líder da Recepção",
    "Funcionário da Recepção Responsável",
  ])("%s não lê", async (nome) => {
    const dashboard = await dashboardDe(nome);

    const contagem = await dashboard.contagens();
    const lista = await dashboard.providenciasEmAberto({ filtro: null, pagina: 1, limite: 5 });

    expect(!contagem.ok && contagem.error).toBeInstanceOf(ForbiddenError);
    expect(!lista.ok && lista.error).toBeInstanceOf(ForbiddenError);
  });
});
