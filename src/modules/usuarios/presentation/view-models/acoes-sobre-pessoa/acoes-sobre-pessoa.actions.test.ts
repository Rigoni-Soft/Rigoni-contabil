import { ok } from "@/shared/kernel/result";

import { listarAcoesSobrePessoaAction } from "./acoes-sobre-pessoa.actions";

const executeMock = jest.fn();

jest.mock("@/main/usuarios.factory", () => ({
  makeListarAcoesSobrePessoa: async () => ({ execute: executeMock }),
}));

const ID = "11111111-1111-4111-8111-111111111111";

describe("listarAcoesSobrePessoaAction (integração)", () => {
  beforeEach(() => executeMock.mockReset());

  it("devolve VALIDATION_ERROR sem chamar o caso de uso quando o id não é UUID", async () => {
    const resultado = await listarAcoesSobrePessoaAction({ usuarioId: "nao-uuid" });

    expect(!resultado.ok && resultado.error.code).toBe("VALIDATION_ERROR");
    expect(executeMock).not.toHaveBeenCalled();
  });

  it("devolve as ações que o caso de uso permite", async () => {
    executeMock.mockResolvedValue(ok(["desativar"]));

    expect(await listarAcoesSobrePessoaAction({ usuarioId: ID })).toEqual({
      ok: true,
      data: ["desativar"],
    });
  });
});
