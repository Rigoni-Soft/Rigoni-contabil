import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { err, ok } from "@/shared/kernel/result";

import {
  contarNotificacoesNaoVistasAction,
  listarNotificacoesAction,
  marcarNotificacaoVistaAction,
} from "./notificacoes.actions";

const listarMock = jest.fn();
const contarMock = jest.fn();
const marcarMock = jest.fn();

jest.mock("@/main/notificacoes.factory", () => ({
  makeListarNotificacoes: () => ({ execute: listarMock }),
  makeContarNotificacoesNaoVistas: () => ({ execute: contarMock }),
  makeMarcarNotificacaoVista: () => ({ execute: marcarMock }),
}));

const AVISO_ID = "123e4567-e89b-42d3-a456-426614174000";
const CURSOR = { visto: false, criadoEm: "2026-02-01T10:34:00.123456+00:00", id: AVISO_ID };

beforeEach(() => {
  listarMock.mockReset();
  contarMock.mockReset();
  marcarMock.mockReset();
});

describe("listarNotificacoesAction", () => {
  it.each([
    ["cursor sem id", { visto: false, criadoEm: CURSOR.criadoEm }],
    ["cursor com data inválida", { ...CURSOR, criadoEm: "ontem" }],
    ["cursor com id inválido", { ...CURSOR, id: "x" }],
  ])("%s: VALIDATION_ERROR, sem chamar o caso de uso", async (_nome, cursor) => {
    const resultado = await listarNotificacoesAction(cursor);

    expect(resultado).toMatchObject({ ok: false, error: { code: "VALIDATION_ERROR" } });
    expect(listarMock).not.toHaveBeenCalled();
  });

  it("sem cursor, lista a primeira página", async () => {
    const pagina = { itens: [], proximoCursor: null };
    listarMock.mockResolvedValue(ok(pagina));

    const resultado = await listarNotificacoesAction(undefined);

    expect(resultado).toEqual({ ok: true, data: pagina });
    expect(listarMock).toHaveBeenCalledWith(null);
  });

  it("repassa o cursor válido", async () => {
    listarMock.mockResolvedValue(ok({ itens: [], proximoCursor: null }));

    await listarNotificacoesAction(CURSOR);

    expect(listarMock).toHaveBeenCalledWith(CURSOR);
  });

  it("devolve o erro do caso de uso (sem sessão)", async () => {
    listarMock.mockResolvedValue(err(new ForbiddenError("Faça login.")));

    const resultado = await listarNotificacoesAction(undefined);

    expect(resultado).toMatchObject({ ok: false, error: { code: "FORBIDDEN" } });
  });
});

describe("contarNotificacoesNaoVistasAction", () => {
  it("devolve a contagem", async () => {
    contarMock.mockResolvedValue(ok(3));

    expect(await contarNotificacoesNaoVistasAction()).toEqual({ ok: true, data: 3 });
  });

  it("devolve o erro do caso de uso (sem sessão)", async () => {
    contarMock.mockResolvedValue(err(new ForbiddenError("Faça login.")));

    expect(await contarNotificacoesNaoVistasAction()).toMatchObject({
      ok: false,
      error: { code: "FORBIDDEN" },
    });
  });
});

describe("marcarNotificacaoVistaAction", () => {
  it("recusa id inválido sem chamar o caso de uso", async () => {
    const resultado = await marcarNotificacaoVistaAction("não-e-uuid");

    expect(resultado).toMatchObject({ ok: false, error: { code: "VALIDATION_ERROR" } });
    expect(marcarMock).not.toHaveBeenCalled();
  });

  it("marca o notificacao e devolve sucesso", async () => {
    marcarMock.mockResolvedValue(ok(undefined));

    const resultado = await marcarNotificacaoVistaAction(AVISO_ID);

    expect(resultado.ok).toBe(true);
    expect(marcarMock).toHaveBeenCalledWith(AVISO_ID);
  });

  it("devolve o erro do caso de uso (sem sessão)", async () => {
    marcarMock.mockResolvedValue(err(new ForbiddenError("Faça login.")));

    expect(await marcarNotificacaoVistaAction(AVISO_ID)).toMatchObject({
      ok: false,
      error: { code: "FORBIDDEN" },
    });
  });
});
