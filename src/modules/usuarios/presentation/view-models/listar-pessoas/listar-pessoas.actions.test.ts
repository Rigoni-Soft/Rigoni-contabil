import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { TAMANHO_MAXIMO_DO_TERMO_DE_BUSCA } from "@/shared/kernel/texto";
import { err, ok } from "@/shared/kernel/result";

import { listarPessoasAction } from "./listar-pessoas.actions";

const executeMock = jest.fn();

jest.mock("@/main/usuarios.factory", () => ({
  makeListarPessoas: () => ({ execute: executeMock }),
}));

describe("listarPessoasAction (integração)", () => {
  beforeEach(() => executeMock.mockReset());

  it.each([
    [{ termo: "a".repeat(TAMANHO_MAXIMO_DO_TERMO_DE_BUSCA + 1) }],
    [{ setor: 7 }],
    [{ situacao: "talvez" }],
  ])("devolve VALIDATION_ERROR sem chamar o caso de uso para filtro inválido", async (input) => {
    const resultado = await listarPessoasAction(input);

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.error.code).toBe("VALIDATION_ERROR");
    expect(executeMock).not.toHaveBeenCalled();
  });

  it("repassa o filtro válido ao caso de uso e devolve as pessoas", async () => {
    executeMock.mockResolvedValue(ok([{ id: "u1" }]));

    const resultado = await listarPessoasAction({ setor: "rh", situacao: "ativo", termo: "ana" });

    expect(executeMock).toHaveBeenCalledWith({ setor: "rh", situacao: "ativo", termo: "ana" });
    expect(resultado).toEqual({ ok: true, data: [{ id: "u1" }] });
  });

  it("devolve a recusa do caso de uso (papel sem acesso) como erro", async () => {
    executeMock.mockResolvedValue(err(new ForbiddenError("Sem acesso.")));

    const resultado = await listarPessoasAction({});

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.error.code).toBe("FORBIDDEN");
  });
});
