import { Ficha } from "@/modules/fichas/domain/entities/ficha.entity";
import { SupabaseDashboardDoSocietarioRepository } from "@/modules/fichas/infra/repositories/dashboard-do-societario.repository";
import { SupabaseExpurgoDeFichasRepository } from "@/modules/fichas/infra/repositories/expurgo-de-fichas.repository";
import { SupabaseFichaRepository } from "@/modules/fichas/infra/repositories/ficha.repository";
import { ConflictError } from "@/shared/errors/conflict.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { TIPOS_DE_FICHA, type TipoDeFichaValor } from "@/shared/kernel/tipos-de-ficha";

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

const fichasDe = async (nome: string) =>
  new SupabaseFichaRepository(await entrarComoAtor(ator(nome)));
const idDe = async (nome: string) => {
  const { data, error } = await (await entrarComoAtor(ator(nome))).auth.getUser();
  if (error) throw new Error(error.message);
  return data.user.id;
};

const idsCriados: string[] = [];
const linhas = async (tabela: string, coluna: string, valor: string) => {
  const { data, error } = await adminDoBanco().from(tabela).select("*").eq(coluna, valor);
  if (error) throw new Error(`${tabela}: ${error.message}`);
  return data as Record<string, unknown>[];
};

async function novaFicha(
  tipo: TipoDeFichaValor,
  estado = "rascunho",
  empresa: Record<string, unknown> = { razaoSocial: ["Cancelável Ltda"], regime: "mei" },
) {
  const id = crypto.randomUUID();
  idsCriados.push(id);
  const ficha = Ficha.builder().comId(id).comTipo(tipo).comCriadaPor("qualquer").build();
  if (!ficha.ok) throw new Error(ficha.error.message);
  const criada = await (await fichasDe("Funcionário do ADM")).criar(ficha.value);
  if (!criada.ok) throw new Error(criada.error.message);
  const admin = adminDoBanco();
  const passo = await admin.from("ficha_passos").insert({
    ficha_id: id,
    passo: "empresa",
    dados: empresa,
    atualizado_por: await idDe("Admin"),
  });
  if (passo.error) throw new Error(passo.error.message);
  const { error } = await admin
    .from("fichas")
    .update({
      estado,
      verificada_em: ["confirmada", "concluida"].includes(estado) ? new Date().toISOString() : null,
    })
    .eq("id", id);
  if (error) throw new Error(error.message);
  return id;
}

beforeAll(async () => {
  await prepararAtores(CASOS_DA_FICHA);
});

afterAll(async () => {
  const admin = adminDoBanco();
  await admin.from("fichas").delete().in("id", idsCriados);
  await admin.from("registros_auditoria").delete().in("alvo", idsCriados);
  await removerAtores(CASOS_DA_FICHA);
});

describe("cancelar até a confirmação", () => {
  it.each(TIPOS_DE_FICHA)(
    "o ADM cancela a Ficha de %s com motivo: grava a data, a linha do tempo e a auditoria",
    async (tipo) => {
      const id = await novaFicha(tipo, "aguardando_confirmacao");

      const cancelada = await (await fichasDe("Funcionário do ADM")).cancelar(id, "Duplicada");

      expect(cancelada.ok).toBe(true);
      expect((await linhas("fichas", "id", id))[0]).toMatchObject({ estado: "cancelada" });
      expect((await linhas("fichas", "id", id))[0].cancelada_em).not.toBeNull();
      expect(await linhas("ficha_linha_do_tempo", "ficha_id", id)).toContainEqual(
        expect.objectContaining({ evento: "cancelada", motivo: "Duplicada" }),
      );
      expect(await linhas("registros_auditoria", "alvo", id)).toContainEqual(
        expect.objectContaining({ acao: "ficha.cancelada" }),
      );
    },
  );

  it.each(TIPOS_DE_FICHA)(
    "exige o motivo e recusa quem não é do ADM nem Admin (%s)",
    async (tipo) => {
      const id = await novaFicha(tipo);

      const semMotivo = await (await fichasDe("Admin")).cancelar(id, "  ");
      const societario = await (await fichasDe("Funcionário do Societário")).cancelar(id, "x");

      expect(semMotivo.ok).toBe(false);
      expect(!societario.ok && societario.error).toBeInstanceOf(ForbiddenError);
      expect((await linhas("fichas", "id", id))[0]).toMatchObject({ estado: "rascunho" });
    },
  );

  it("o Líder do Societário cancela só com a delegação da Ficha", async () => {
    const id = await novaFicha("abertura", "aguardando_confirmacao");
    const lider = await fichasDe("Líder do Societário");

    const semDelegacao = await lider.cancelar(id, "Duplicada");
    await (await fichasDe("Admin")).delegar(id, await idDe("Líder do Societário"));
    const comDelegacao = await lider.cancelar(id, "Duplicada");

    expect(!semDelegacao.ok && semDelegacao.error).toBeInstanceOf(ForbiddenError);
    expect(comDelegacao.ok).toBe(true);
    expect((await linhas("fichas", "id", id))[0]).toMatchObject({ estado: "cancelada" });
  });

  it("a delegação não cancela a Ficha já confirmada", async () => {
    const id = await novaFicha("abertura", "aguardando_confirmacao");
    await (await fichasDe("Admin")).delegar(id, await idDe("Líder do Societário"));
    await adminDoBanco().from("fichas").update({ estado: "confirmada" }).eq("id", id);

    const cancelada = await (await fichasDe("Líder do Societário")).cancelar(id, "x");

    expect(cancelada.ok).toBe(false);
    expect((await linhas("fichas", "id", id))[0]).toMatchObject({ estado: "confirmada" });
  });

  it.each(
    TIPOS_DE_FICHA.flatMap((tipo) => ["confirmada", "concluida"].map((estado) => [tipo, estado])),
  )("não cancela a Ficha de %s %s por aqui", async (tipo, estado) => {
    const id = await novaFicha(tipo as TipoDeFichaValor, estado);

    const cancelada = await (await fichasDe("Admin")).cancelar(id, "x");

    expect(!cancelada.ok && cancelada.error).toBeInstanceOf(ConflictError);
  });
});

describe("pedir o cancelamento, anuir e negar", () => {
  it.each(TIPOS_DE_FICHA)(
    "o Admin pede, o Líder do Societário anui e a Ficha de %s é cancelada",
    async (tipo) => {
      const id = await novaFicha(tipo, "confirmada");
      const admin = await fichasDe("Admin");

      const pedida = await admin.pedirCancelamento(id, "Cliente desistiu");
      const repetida = await admin.pedirCancelamento(id, "Cliente desistiu");
      const lida = await admin.buscarPorId(id);
      const anuida = await (
        await fichasDe("Líder do Societário")
      ).decidirCancelamento(id, true, null);

      expect(pedida.ok).toBe(true);
      expect(!repetida.ok && repetida.error).toBeInstanceOf(ConflictError);
      expect(lida.ok && lida.value?.pedidoDeCancelamento).toMatchObject({
        justificativa: "Cliente desistiu",
        pedidoPor: await idDe("Admin"),
      });
      expect(anuida.ok).toBe(true);
      expect((await linhas("fichas", "id", id))[0]).toMatchObject({ estado: "cancelada" });
      expect((await linhas("ficha_pedidos_de_cancelamento", "ficha_id", id))[0]).toMatchObject({
        decisao: "anuido",
        decidido_por: await idDe("Líder do Societário"),
      });
      const eventos = (await linhas("ficha_linha_do_tempo", "ficha_id", id)).map((e) => e.evento);
      expect(eventos).toEqual(
        expect.arrayContaining(["cancelamento_pedido", "cancelamento_anuido", "cancelada"]),
      );
    },
  );

  it.each(TIPOS_DE_FICHA)(
    "negar mantém a Ficha de %s confirmada, guarda o motivo e cita quem pediu",
    async (tipo) => {
      const id = await novaFicha(tipo, "confirmada");
      expect(
        (await (await fichasDe("Funcionário do ADM")).pedirCancelamento(id, "Engano")).ok,
      ).toBe(true);

      const semMotivo = await (
        await fichasDe("Líder do Societário")
      ).decidirCancelamento(id, false, null);
      const negada = await (
        await fichasDe("Líder do Societário")
      ).decidirCancelamento(id, false, "Já está em andamento");

      expect(semMotivo.ok).toBe(false);
      expect(negada.ok).toBe(true);
      expect((await linhas("fichas", "id", id))[0]).toMatchObject({ estado: "confirmada" });
      expect((await linhas("ficha_pedidos_de_cancelamento", "ficha_id", id))[0]).toMatchObject({
        decisao: "negado",
        motivo_da_decisao: "Já está em andamento",
      });
      const negativa = (await linhas("ficha_linha_do_tempo", "ficha_id", id)).find(
        (e) => e.evento === "cancelamento_negado",
      );
      expect(negativa).toMatchObject({ motivo: "Já está em andamento" });
      expect(negativa?.envolvido_nome).not.toBeNull();
      const denovo = await (await fichasDe("Admin")).pedirCancelamento(id, "Pedido novo");
      expect(denovo.ok).toBe(true);
    },
  );

  it.each(["Admin", "Funcionário do Societário", "Líder do ADM"])(
    "%s não decide o pedido",
    async (nome) => {
      const id = await novaFicha("alteracao", "confirmada");
      await (await fichasDe("Admin")).pedirCancelamento(id, "x");

      const decidida = await (await fichasDe(nome)).decidirCancelamento(id, true, null);

      expect(!decidida.ok && decidida.error).toBeInstanceOf(ForbiddenError);
    },
  );

  it("sem pedido não há o que decidir", async () => {
    const id = await novaFicha("alteracao", "confirmada");

    const decidida = await (
      await fichasDe("Líder do Societário")
    ).decidirCancelamento(id, true, null);

    expect(!decidida.ok && decidida.error).toBeInstanceOf(ConflictError);
  });

  it("com pedido por decidir o banco não deixa concluir", async () => {
    const id = await novaFicha("alteracao", "confirmada");
    await (await fichasDe("Admin")).pedirCancelamento(id, "x");

    const { error } = await adminDoBanco()
      .from("fichas")
      .update({ estado: "concluida" })
      .eq("id", id);

    expect(error?.code).toBe("55000");
  });

  it("dois pedidos ao mesmo tempo: um passa e o outro recebe o conflito, não um erro cru", async () => {
    const id = await novaFicha("alteracao", "confirmada");
    const [um, outro] = await Promise.all([
      (await fichasDe("Admin")).pedirCancelamento(id, "Primeiro"),
      (await fichasDe("Funcionário do ADM")).pedirCancelamento(id, "Segundo"),
    ]);

    expect([um.ok, outro.ok].filter(Boolean)).toHaveLength(1);
    const recusado = um.ok ? outro : um;
    expect(!recusado.ok && recusado.error).toBeInstanceOf(ConflictError);
    expect(!recusado.ok && recusado.error.message).toMatch(/pedido de cancelamento/);
  });

  it("devolver a Ficha encerra o pedido pendente, que não fica órfão", async () => {
    const id = await novaFicha("alteracao", "confirmada");
    await (await fichasDe("Admin")).pedirCancelamento(id, "x");

    const { error } = await adminDoBanco()
      .from("fichas")
      .update({ estado: "devolvida" })
      .eq("id", id);

    expect(error).toBeNull();
    expect((await linhas("ficha_pedidos_de_cancelamento", "ficha_id", id))[0]).toMatchObject({
      decisao: "negado",
      decidido_por: null,
      motivo_da_decisao: "A Ficha saiu de confirmada antes da decisão",
    });
    expect(
      (await linhas("ficha_pedidos_de_cancelamento", "ficha_id", id))[0].decidido_em,
    ).not.toBeNull();
  });

  it("o pedido encerrado porque a Ficha foi devolvida deixa linha do tempo e auditoria", async () => {
    const id = await novaFicha("alteracao", "confirmada");
    await (await fichasDe("Admin")).pedirCancelamento(id, "x");

    const devolvida = await (await fichasDe("Líder do Societário")).devolver(id, "Faltou o RG");

    expect(devolvida.ok).toBe(true);
    const encerramento = (await linhas("ficha_linha_do_tempo", "ficha_id", id)).find(
      (evento) => evento.evento === "cancelamento_negado",
    );
    expect(encerramento).toMatchObject({
      motivo: "A Ficha saiu de confirmada antes da decisão",
    });
    expect(await linhas("registros_auditoria", "alvo", id)).toContainEqual(
      expect.objectContaining({ acao: "ficha.cancelamento_negado" }),
    );
  });

  it("a concluída nunca se cancela nem aceita pedido", async () => {
    const id = await novaFicha("alteracao", "concluida");

    const pedida = await (await fichasDe("Admin")).pedirCancelamento(id, "x");

    expect(!pedida.ok && pedida.error).toBeInstanceOf(ConflictError);
  });
});

describe("ponto sem volta", () => {
  it("abertura: com o CNPJ registrado o pedido é recusado", async () => {
    const livre = await novaFicha("abertura", "confirmada");
    const registrada = await novaFicha("abertura", "confirmada", {
      razaoSocial: ["Registrada Ltda"],
      regime: "mei",
      cnpj: "11222333000181",
    });

    const doLivre = await (await fichasDe("Admin")).pedirCancelamento(livre, "x");
    const daRegistrada = await (await fichasDe("Admin")).pedirCancelamento(registrada, "x");
    const lida = await (await fichasDe("Admin")).buscarPorId(registrada);

    expect(doLivre.ok).toBe(true);
    expect(!daRegistrada.ok && daRegistrada.error).toBeInstanceOf(ConflictError);
    expect(!daRegistrada.ok && daRegistrada.error.message).toMatch(/ponto sem volta/);
    expect(lida.ok && lida.value?.pontoSemVolta).toBe(true);
  });

  it("transferência: o primeiro item obrigatório marcado fecha o pedido", async () => {
    const id = await novaFicha("transferencia", "confirmada", {
      razaoSocial: ["Transferida Ltda"],
      regime: "mei",
    });
    const marcado = await adminDoBanco()
      .from("ficha_providencias")
      .insert({
        ficha_id: id,
        chave: "procuracao_do_escritorio",
        estado: "a_fazer",
        marcado_por: await idDe("Funcionário do Societário"),
      });
    if (marcado.error) throw new Error(marcado.error.message);

    const antes = await (await fichasDe("Admin")).buscarPorId(id);
    await adminDoBanco()
      .from("ficha_providencias")
      .update({ estado: "feito" })
      .eq("ficha_id", id)
      .eq("chave", "procuracao_do_escritorio");
    const pedida = await (await fichasDe("Admin")).pedirCancelamento(id, "x");

    expect(antes.ok && antes.value?.pontoSemVolta).toBe(false);
    expect(!pedida.ok && pedida.error).toBeInstanceOf(ConflictError);
  });

  it("alteração e baixa não têm ponto sem volta antes da conclusão", async () => {
    for (const tipo of ["alteracao", "baixa"] as const) {
      const id = await novaFicha(tipo, "confirmada");

      const lida = await (await fichasDe("Admin")).buscarPorId(id);
      const pedida = await (await fichasDe("Admin")).pedirCancelamento(id, "x");

      expect(lida.ok && lida.value?.pontoSemVolta).toBe(false);
      expect(pedida.ok).toBe(true);
    }
  });

  it("anuir recusa se o ponto sem volta passou depois do pedido, e negar segue aceito", async () => {
    const id = await novaFicha("abertura", "confirmada");
    expect((await (await fichasDe("Admin")).pedirCancelamento(id, "x")).ok).toBe(true);
    await adminDoBanco()
      .from("ficha_passos")
      .update({
        dados: { razaoSocial: ["Registrada Ltda"], regime: "mei", cnpj: "11222333000181" },
      })
      .eq("ficha_id", id)
      .eq("passo", "empresa");

    const lider = await fichasDe("Líder do Societário");
    const anuida = await lider.decidirCancelamento(id, true, null);
    const negada = await lider.decidirCancelamento(id, false, "CNPJ já registrado");

    expect(!anuida.ok && anuida.error).toBeInstanceOf(ConflictError);
    expect(negada.ok).toBe(true);
  });
});

describe("contagem do dashboard", () => {
  it("o pedido pendente entra em pedidosDeCancelamentoAAnuir e sai quando é decidido", async () => {
    const dashboard = new SupabaseDashboardDoSocietarioRepository(
      await entrarComoAtor(ator("Líder do Societário")),
    );
    const antes = await dashboard.contagens();
    const id = await novaFicha("alteracao", "confirmada");
    await (await fichasDe("Admin")).pedirCancelamento(id, "x");

    const durante = await dashboard.contagens();
    await (await fichasDe("Líder do Societário")).decidirCancelamento(id, false, "Segue");
    const depois = await dashboard.contagens();

    if (!antes.ok || !durante.ok || !depois.ok) throw new Error("contagens falharam");
    expect(
      durante.value.pedidosDeCancelamentoAAnuir - antes.value.pedidosDeCancelamentoAAnuir,
    ).toBe(1);
    expect(depois.value.pedidosDeCancelamentoAAnuir).toBe(antes.value.pedidosDeCancelamentoAAnuir);
  });
});

describe("lista com pedido de cancelamento pendente", () => {
  it("só traz a Ficha com pedido pendente, e some quando o pedido é decidido", async () => {
    const comPedido = await novaFicha("alteracao", "confirmada");
    const semPedido = await novaFicha("alteracao", "confirmada");
    await (await fichasDe("Admin")).pedirCancelamento(comPedido, "x");
    const lider = await fichasDe("Líder do Societário");

    const durante = await lider.listar({ estado: "confirmada", comPedidoDeCancelamento: true });
    await lider.decidirCancelamento(comPedido, false, "Segue");
    const depois = await lider.listar({ estado: "confirmada", comPedidoDeCancelamento: true });

    if (!durante.ok || !depois.ok) throw new Error("listas falharam");
    const idsDurante = durante.value.map((ficha) => ficha.id);
    expect(idsDurante).toContain(comPedido);
    expect(idsDurante).not.toContain(semPedido);
    expect(depois.value.map((ficha) => ficha.id)).not.toContain(comPedido);
  });
});

describe("expurgo da Ficha cancelada há mais de 90 dias", () => {
  const expurgos = () => new SupabaseExpurgoDeFichasRepository(adminDoBanco());
  const diasAtras = (dias: number) => new Date(Date.now() - dias * 86_400_000).toISOString();

  async function canceladaHa(dias: number) {
    const id = await novaFicha("abertura", "cancelada");
    await adminDoBanco()
      .from("fichas")
      .update({ cancelada_em: diasAtras(dias) })
      .eq("id", id);
    const documento = await adminDoBanco()
      .from("ficha_documentos")
      .insert({
        id: crypto.randomUUID(),
        ficha_id: id,
        categoria: "outros",
        rotulo: "Foto",
        versao: 1,
        caminho: `${id}/foto.pdf`,
        nome_do_arquivo: "foto.pdf",
        tipo_mime: "application/pdf",
        tamanho_em_bytes: 10,
        enviado_por: await idDe("Funcionário do ADM"),
      });
    if (documento.error) throw new Error(documento.error.message);
    return id;
  }

  it("lista só as de mais de 90 dias", async () => {
    const velha = await canceladaHa(91);
    const recente = await canceladaHa(89);

    const lista = await expurgos().listarCanceladasParaExpurgo(1000);

    expect(lista.ok && lista.value).toContain(velha);
    expect(lista.ok && lista.value).not.toContain(recente);
  });

  it("expurgada, a Ficha fica na lista de arquivos a apagar até a limpeza ser concluída", async () => {
    const velha = await canceladaHa(100);

    await expurgos().expurgar(velha);
    const antes = await expurgos().listarComArquivosAApagar(1000);
    const concluida = await expurgos().concluirArquivosApagados(velha);
    const depois = await expurgos().listarComArquivosAApagar(1000);

    expect(antes.ok && antes.value).toContain(velha);
    expect(concluida.ok).toBe(true);
    expect(depois.ok && depois.value).not.toContain(velha);
  });

  it("o expurgo recusado não deixa arquivos a apagar", async () => {
    const recente = await canceladaHa(10);

    await expurgos().expurgar(recente);

    const lista = await expurgos().listarComArquivosAApagar(1000);
    expect(lista.ok && lista.value).not.toContain(recente);
  });

  it("apaga a Ficha velha com o que depende dela e recusa a recente e a que não está cancelada", async () => {
    const velha = await canceladaHa(120);
    const recente = await canceladaHa(10);
    const confirmada = await novaFicha("abertura", "confirmada");

    const apagada = await expurgos().expurgar(velha);
    const denovo = await expurgos().expurgar(velha);
    const daRecente = await expurgos().expurgar(recente);
    const daConfirmada = await expurgos().expurgar(confirmada);

    expect(apagada).toEqual({ ok: true, value: true });
    expect(denovo).toEqual({ ok: true, value: false });
    expect(daRecente).toEqual({ ok: true, value: false });
    expect(daConfirmada).toEqual({ ok: true, value: false });
    expect(await linhas("fichas", "id", velha)).toEqual([]);
    expect(await linhas("ficha_documentos", "ficha_id", velha)).toEqual([]);
    expect(await linhas("fichas", "id", recente)).toHaveLength(1);
  });

  it("audita o expurgo com o Admin ativo mais antigo quando quem cancelou e quem criou já não têm perfil", async () => {
    const velha = await canceladaHa(100);
    await adminDoBanco().from("fichas").update({ criada_por: crypto.randomUUID() }).eq("id", velha);

    const expurgada = await expurgos().expurgar(velha);

    const auditoria = (await linhas("registros_auditoria", "alvo", velha)).find(
      (linha) => linha.acao === "ficha.expurgada",
    );
    expect(expurgada).toEqual({ ok: true, value: true });
    expect(auditoria).toBeDefined();
    const perfil = await linhas("perfis", "id", String(auditoria?.ator));
    expect(perfil[0]).toMatchObject({ papel: "admin", desativado_em: null });
  });

  it("audita o expurgo mesmo quando a Ficha foi cancelada sem ator na linha do tempo", async () => {
    const velha = await canceladaHa(100);

    await expurgos().expurgar(velha);

    const auditoria = await linhas("registros_auditoria", "alvo", velha);
    expect(auditoria).toContainEqual(expect.objectContaining({ acao: "ficha.expurgada" }));
  });
});
