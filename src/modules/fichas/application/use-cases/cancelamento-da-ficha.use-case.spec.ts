import type { ArquivoDaFichaStorage } from "@/modules/fichas/application/ports/out/arquivo-da-ficha.provider";
import type { ExpurgoDeFichasRepository } from "@/modules/fichas/application/ports/out/expurgo-de-fichas.repository";
import { ExpurgarFichasCanceladas } from "@/modules/fichas/application/use-cases/expurgar-fichas-canceladas.use-case";
import { TransitarFicha } from "@/modules/fichas/application/use-cases/transitar-ficha.use-case";
import { ConflictError } from "@/shared/errors/conflict.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { PersistenciaError } from "@/shared/errors/persistencia.error";
import { err, ok } from "@/shared/kernel/result";

import {
  ADMIN,
  FICHA_CONFIRMAVEL,
  fichaDeAbertura,
  FichaRepositoryEmMemoria,
  LIDER_ADM,
  LIDER_SOCIETARIO,
  NotificadorEspiao,
  sessaoDe,
} from "../../../../../test-support/fichas-falsas";

const PEDIDO = { pedidoPor: "adm-1", justificativa: "Desistiu", pedidoEm: null };

function cenario(ator: Parameters<typeof sessaoDe>[0], estado: string, extra = {}) {
  const fichas = new FichaRepositoryEmMemoria();
  fichas.fichas.set("ficha-1", fichaDeAbertura(FICHA_CONFIRMAVEL, estado, extra));
  const notificador = new NotificadorEspiao();
  return { fichas, notificador, caso: new TransitarFicha(sessaoDe(ator), fichas, notificador) };
}

describe("TransitarFicha: cancelamento", () => {
  it("o ADM cancela antes da confirmação, com o motivo aparado", async () => {
    const { fichas, caso } = cenario(LIDER_ADM, "rascunho");

    const resultado = await caso.execute({
      fichaId: "ficha-1",
      acao: "cancelar",
      motivo: "  Duplicada ",
    });

    expect(resultado.ok).toBe(true);
    expect(fichas.transicoes).toEqual([["cancelar", "ficha-1", "Duplicada"]]);
  });

  it("depois da confirmação o cancelamento direto é recusado e nada é gravado", async () => {
    const { fichas, caso } = cenario(ADMIN, "confirmada");

    const resultado = await caso.execute({ fichaId: "ficha-1", acao: "cancelar", motivo: "x" });

    expect(!resultado.ok && resultado.error).toBeInstanceOf(ConflictError);
    expect(fichas.transicoes).toEqual([]);
  });

  it("o Admin pede o cancelamento da Ficha confirmada", async () => {
    const { fichas, caso } = cenario(ADMIN, "confirmada");

    const resultado = await caso.execute({
      fichaId: "ficha-1",
      acao: "pedir_cancelamento",
      justificativa: " Desistiu ",
    });

    expect(resultado.ok).toBe(true);
    expect(fichas.transicoes).toEqual([["pedirCancelamento", "ficha-1", "Desistiu"]]);
  });

  it("o pedido e a decisão avisam o Notificador, e o cancelamento direto não", async () => {
    const pedir = cenario(ADMIN, "confirmada");
    const anuir = cenario(LIDER_SOCIETARIO, "confirmada", { pedidoDeCancelamento: PEDIDO });
    const negar = cenario(LIDER_SOCIETARIO, "confirmada", { pedidoDeCancelamento: PEDIDO });
    const direto = cenario(LIDER_ADM, "rascunho");

    await pedir.caso.execute({
      fichaId: "ficha-1",
      acao: "pedir_cancelamento",
      justificativa: "Desistiu",
    });
    await anuir.caso.execute({ fichaId: "ficha-1", acao: "anuir_cancelamento" });
    await negar.caso.execute({
      fichaId: "ficha-1",
      acao: "negar_cancelamento",
      motivo: "Em curso",
    });
    await direto.caso.execute({ fichaId: "ficha-1", acao: "cancelar", motivo: "Duplicada" });

    expect(pedir.notificador.avisadas).toEqual(["ficha-1"]);
    expect(anuir.notificador.avisadas).toEqual(["ficha-1"]);
    expect(negar.notificador.avisadas).toEqual(["ficha-1"]);
    expect(direto.notificador.avisadas).toEqual([]);
  });

  it("o Líder do Societário anui e nega, e só ele", async () => {
    const anuir = cenario(LIDER_SOCIETARIO, "confirmada", { pedidoDeCancelamento: PEDIDO });
    const negar = cenario(LIDER_SOCIETARIO, "confirmada", { pedidoDeCancelamento: PEDIDO });
    const admin = cenario(ADMIN, "confirmada", { pedidoDeCancelamento: PEDIDO });

    await anuir.caso.execute({ fichaId: "ficha-1", acao: "anuir_cancelamento" });
    await negar.caso.execute({
      fichaId: "ficha-1",
      acao: "negar_cancelamento",
      motivo: " Em curso ",
    });
    const recusada = await admin.caso.execute({ fichaId: "ficha-1", acao: "anuir_cancelamento" });

    expect(anuir.fichas.transicoes).toEqual([["decidirCancelamento", "ficha-1", true, null]]);
    expect(negar.fichas.transicoes).toEqual([
      ["decidirCancelamento", "ficha-1", false, "Em curso"],
    ]);
    expect(!recusada.ok && recusada.error).toBeInstanceOf(ForbiddenError);
    expect(admin.fichas.transicoes).toEqual([]);
  });

  it("a Ficha concluída nunca se cancela nem aceita pedido", async () => {
    const { fichas, caso } = cenario(ADMIN, "concluida");

    const direto = await caso.execute({ fichaId: "ficha-1", acao: "cancelar", motivo: "x" });
    const pedido = await caso.execute({
      fichaId: "ficha-1",
      acao: "pedir_cancelamento",
      justificativa: "x",
    });

    expect(!direto.ok && direto.error).toBeInstanceOf(ConflictError);
    expect(!pedido.ok && pedido.error).toBeInstanceOf(ConflictError);
    expect(fichas.transicoes).toEqual([]);
  });
});

class ExpurgoEmMemoria implements ExpurgoDeFichasRepository {
  readonly expurgadas: string[] = [];
  readonly concluidas: string[] = [];
  naoEraCandidata = new Set<string>();
  falharEm: string | null = null;
  falharAoConcluir: string | null = null;

  constructor(
    private readonly candidatas: string[],
    private readonly arquivosPendentes: string[] = [],
  ) {}

  async listarCanceladasParaExpurgo() {
    return ok(this.candidatas);
  }

  async expurgar(fichaId: string) {
    if (this.falharEm === fichaId) return err(new PersistenciaError("Banco fora"));
    if (this.naoEraCandidata.has(fichaId)) return ok(false);
    this.expurgadas.push(fichaId);
    this.arquivosPendentes.push(fichaId);
    return ok(true);
  }

  async listarComArquivosAApagar() {
    return ok([...this.arquivosPendentes]);
  }

  async concluirArquivosApagados(fichaId: string) {
    if (this.falharAoConcluir === fichaId) return err(new PersistenciaError("Banco fora"));
    this.arquivosPendentes.splice(this.arquivosPendentes.indexOf(fichaId), 1);
    this.concluidas.push(fichaId);
    return ok(undefined);
  }
}

class ArquivosEmMemoria implements ArquivoDaFichaStorage {
  readonly removidos: string[] = [];
  falharEm: string | null = null;

  async enviar() {
    return ok(undefined);
  }

  async link() {
    return ok("https://exemplo.test");
  }

  async remover() {
    return ok(undefined);
  }

  async removerTodosDaFicha(fichaId: string) {
    if (this.falharEm === fichaId) return err(new PersistenciaError("Storage fora"));
    this.removidos.push(fichaId);
    return ok(undefined);
  }
}

describe("ExpurgarFichasCanceladas", () => {
  const candidatas = ["a", "b"];

  it("expurga a Ficha no banco e depois apaga a pasta de arquivos de cada uma", async () => {
    const expurgos = new ExpurgoEmMemoria(candidatas);
    const arquivos = new ArquivosEmMemoria();

    const resultado = await new ExpurgarFichasCanceladas(expurgos, arquivos).execute();

    expect(resultado).toEqual({ ok: true, value: { expurgadas: 2, falhas: 0 } });
    expect(expurgos.expurgadas).toEqual(["a", "b"]);
    expect(arquivos.removidos).toEqual(["a", "b"]);
    expect(expurgos.concluidas).toEqual(["a", "b"]);
  });

  it("falha do Storage conta em falhas, mantém a Ficha pendente e a rodada seguinte repete", async () => {
    const expurgos = new ExpurgoEmMemoria(candidatas);
    const arquivos = new ArquivosEmMemoria();
    arquivos.falharEm = "a";
    jest.spyOn(console, "error").mockImplementation(() => undefined);

    const primeira = await new ExpurgarFichasCanceladas(expurgos, arquivos).execute();
    arquivos.falharEm = null;
    expurgos.naoEraCandidata.add("a").add("b");
    const segunda = await new ExpurgarFichasCanceladas(expurgos, arquivos).execute();

    expect(primeira).toEqual({ ok: true, value: { expurgadas: 2, falhas: 1 } });
    expect(segunda).toEqual({ ok: true, value: { expurgadas: 0, falhas: 0 } });
    expect(arquivos.removidos).toEqual(["b", "a"]);
    expect(expurgos.concluidas).toEqual(["b", "a"]);
  });

  it("falha ao concluir a limpeza conta em falhas e a Ficha segue pendente", async () => {
    const expurgos = new ExpurgoEmMemoria(candidatas);
    expurgos.falharAoConcluir = "b";
    const arquivos = new ArquivosEmMemoria();
    jest.spyOn(console, "error").mockImplementation(() => undefined);

    const resultado = await new ExpurgarFichasCanceladas(expurgos, arquivos).execute();

    expect(resultado).toEqual({ ok: true, value: { expurgadas: 2, falhas: 1 } });
    expect(expurgos.concluidas).toEqual(["a"]);
  });

  it("apaga também os arquivos de Fichas expurgadas em rodadas anteriores", async () => {
    const expurgos = new ExpurgoEmMemoria([], ["velha"]);
    const arquivos = new ArquivosEmMemoria();

    const resultado = await new ExpurgarFichasCanceladas(expurgos, arquivos).execute();

    expect(resultado).toEqual({ ok: true, value: { expurgadas: 0, falhas: 0 } });
    expect(arquivos.removidos).toEqual(["velha"]);
  });

  it("se o banco falha no expurgo, a Ficha e os arquivos ficam intactos e as outras seguem", async () => {
    const expurgos = new ExpurgoEmMemoria(candidatas);
    expurgos.falharEm = "a";
    const arquivos = new ArquivosEmMemoria();
    jest.spyOn(console, "error").mockImplementation(() => undefined);

    const resultado = await new ExpurgarFichasCanceladas(expurgos, arquivos).execute();

    expect(resultado).toEqual({ ok: true, value: { expurgadas: 1, falhas: 1 } });
    expect(arquivos.removidos).toEqual(["b"]);
  });

  it("a Ficha que o banco não considera mais candidata não conta e não perde arquivos", async () => {
    const expurgos = new ExpurgoEmMemoria(candidatas);
    expurgos.naoEraCandidata.add("a");
    const arquivos = new ArquivosEmMemoria();

    const resultado = await new ExpurgarFichasCanceladas(expurgos, arquivos).execute();

    expect(resultado).toEqual({ ok: true, value: { expurgadas: 1, falhas: 0 } });
    expect(arquivos.removidos).toEqual(["b"]);
  });
});
