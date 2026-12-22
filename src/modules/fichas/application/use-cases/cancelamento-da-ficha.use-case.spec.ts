import type { ArquivoDaFichaStorage } from "@/modules/fichas/application/ports/out/arquivo-da-ficha.provider";
import type {
  ExpurgoDeFichasRepository,
  FichaParaExpurgoDto,
} from "@/modules/fichas/application/ports/out/expurgo-de-fichas.repository";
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
  sessaoDe,
} from "../../../../../test-support/fichas-falsas";

const PEDIDO = { pedidoPor: "adm-1", justificativa: "Desistiu", pedidoEm: null };

function cenario(ator: Parameters<typeof sessaoDe>[0], estado: string, extra = {}) {
  const fichas = new FichaRepositoryEmMemoria();
  fichas.fichas.set("ficha-1", fichaDeAbertura(FICHA_CONFIRMAVEL, estado, extra));
  return { fichas, caso: new TransitarFicha(sessaoDe(ator), fichas) };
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
  naoEraCandidata = new Set<string>();
  falharEm: string | null = null;

  constructor(private readonly candidatas: FichaParaExpurgoDto[]) {}

  async listarCanceladasParaExpurgo() {
    return ok(this.candidatas);
  }

  async expurgar(fichaId: string) {
    if (this.falharEm === fichaId) return err(new PersistenciaError("Banco fora"));
    if (this.naoEraCandidata.has(fichaId)) return ok(false);
    this.expurgadas.push(fichaId);
    return ok(true);
  }
}

class ArquivosEmMemoria implements ArquivoDaFichaStorage {
  readonly removidos: string[][] = [];
  falharEm: string | null = null;

  async enviar() {
    return ok(undefined);
  }

  async link() {
    return ok("https://exemplo.test");
  }

  async remover(caminhos: string[]) {
    if (this.falharEm && caminhos.includes(this.falharEm)) {
      return err(new PersistenciaError("Storage fora"));
    }
    this.removidos.push(caminhos);
    return ok(undefined);
  }
}

describe("ExpurgarFichasCanceladas", () => {
  const candidatas = [
    { fichaId: "a", caminhos: ["a/1.pdf", "a/2.pdf"] },
    { fichaId: "b", caminhos: [] },
  ];

  it("expurga a Ficha no banco e depois apaga os arquivos, de cada candidata", async () => {
    const expurgos = new ExpurgoEmMemoria(candidatas);
    const arquivos = new ArquivosEmMemoria();

    const resultado = await new ExpurgarFichasCanceladas(expurgos, arquivos).execute();

    expect(resultado).toEqual({ ok: true, value: { expurgadas: 2, falhas: 0 } });
    expect(arquivos.removidos[0]).toEqual(["a/1.pdf", "a/2.pdf"]);
    expect(expurgos.expurgadas).toEqual(["a", "b"]);
  });

  it("se o Storage falha depois do expurgo, a Ficha já saiu do banco e o órfão é registrado", async () => {
    const expurgos = new ExpurgoEmMemoria(candidatas);
    const arquivos = new ArquivosEmMemoria();
    arquivos.falharEm = "a/1.pdf";
    const registro = jest.spyOn(console, "error").mockImplementation(() => undefined);

    const resultado = await new ExpurgarFichasCanceladas(expurgos, arquivos).execute();

    expect(resultado).toEqual({ ok: true, value: { expurgadas: 2, falhas: 0 } });
    expect(expurgos.expurgadas).toEqual(["a", "b"]);
    expect(registro).toHaveBeenCalledWith(
      "Ficha expurgada com arquivos órfãos no Storage",
      "a",
      ["a/1.pdf", "a/2.pdf"],
    );
  });

  it("se o banco falha no expurgo, os arquivos ficam intactos e as outras seguem", async () => {
    const expurgos = new ExpurgoEmMemoria(candidatas);
    expurgos.falharEm = "a";
    const arquivos = new ArquivosEmMemoria();
    jest.spyOn(console, "error").mockImplementation(() => undefined);

    const resultado = await new ExpurgarFichasCanceladas(expurgos, arquivos).execute();

    expect(resultado).toEqual({ ok: true, value: { expurgadas: 1, falhas: 1 } });
    expect(arquivos.removidos).toEqual([[]]);
  });

  it("a Ficha que o banco não considera mais candidata não conta e não perde arquivos", async () => {
    const expurgos = new ExpurgoEmMemoria(candidatas);
    expurgos.naoEraCandidata.add("a");
    const arquivos = new ArquivosEmMemoria();

    const resultado = await new ExpurgarFichasCanceladas(expurgos, arquivos).execute();

    expect(resultado).toEqual({ ok: true, value: { expurgadas: 1, falhas: 0 } });
    expect(arquivos.removidos).toEqual([[]]);
  });
});
