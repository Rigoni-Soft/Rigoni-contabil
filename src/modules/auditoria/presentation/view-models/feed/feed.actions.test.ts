import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { err, ok } from "@/shared/kernel/result";

import { buscarAtoresAction, listarRegistrosAction } from "./feed.actions";

const executeMock = jest.fn();
const buscarMock = jest.fn();

jest.mock("@/main/auditoria.factory", () => ({
  makeListarRegistros: () => ({ execute: executeMock }),
  makeBuscarAtores: () => ({ execute: buscarMock }),
}));

describe("listarRegistrosAction (integração)", () => {
  beforeEach(() => executeMock.mockReset());

  it("devolve VALIDATION_ERROR sem chamar o caso de uso quando o período é inválido", async () => {
    const resultado = await listarRegistrosAction({ dataInicio: "não-é-data" });

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.error.code).toBe("VALIDATION_ERROR");
    expect(executeMock).not.toHaveBeenCalled();
  });

  it("devolve VALIDATION_ERROR sem chamar o caso de uso quando o ator não é UUID", async () => {
    const resultado = await listarRegistrosAction({ ator: "joão" });

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) {
      expect(resultado.error.code).toBe("VALIDATION_ERROR");
      expect(resultado.error.fields?.ator).toBeDefined();
    }
    expect(executeMock).not.toHaveBeenCalled();
  });

  it("repassa um ator UUID válido ao caso de uso", async () => {
    executeMock.mockResolvedValue(ok([]));

    const resultado = await listarRegistrosAction({
      ator: "11111111-1111-1111-1111-111111111111",
    });

    expect(resultado).toEqual({ ok: true, data: [] });
    expect(executeMock).toHaveBeenCalledWith({ ator: "11111111-1111-1111-1111-111111111111" });
  });

  it("repassa o filtro validado ao caso de uso e devolve os dados", async () => {
    executeMock.mockResolvedValue(ok([]));

    const resultado = await listarRegistrosAction({ setor: "administrativo" });

    expect(resultado).toEqual({ ok: true, data: [] });
    expect(executeMock).toHaveBeenCalledWith({ setor: "administrativo" });
  });

  it("devolve o ActionResult de erro do caso de uso (ex.: Forbidden)", async () => {
    executeMock.mockResolvedValue(err(new ForbiddenError("Só Admin acessa o feed de auditoria.")));

    const resultado = await listarRegistrosAction({});

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.error.code).toBe("FORBIDDEN");
  });
});

describe("buscarAtoresAction (integração)", () => {
  beforeEach(() => buscarMock.mockReset());

  it("devolve VALIDATION_ERROR sem chamar o caso de uso quando o termo não é texto", async () => {
    const resultado = await buscarAtoresAction({ termo: 42 });

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.error.code).toBe("VALIDATION_ERROR");
    expect(buscarMock).not.toHaveBeenCalled();
  });

  it("repassa o termo ao caso de uso e devolve os atores", async () => {
    const ator = { id: "1", nome: "Ana", setor: "contabil", papel: "funcionario" };
    buscarMock.mockResolvedValue(ok([ator]));

    const resultado = await buscarAtoresAction({ termo: "ana" });

    expect(resultado).toEqual({ ok: true, data: [ator] });
    expect(buscarMock).toHaveBeenCalledWith("ana");
  });

  it("devolve o erro do caso de uso (ex.: quem não é Admin)", async () => {
    buscarMock.mockResolvedValue(err(new ForbiddenError("Só Admin busca atores.")));

    const resultado = await buscarAtoresAction({ termo: "ana" });

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.error.code).toBe("FORBIDDEN");
  });
});
