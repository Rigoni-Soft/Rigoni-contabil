import { revalidatePath } from "next/cache";

import { EstadoInconsistenteError } from "@/shared/errors/estado-inconsistente.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { err, ok } from "@/shared/kernel/result";

import { contarTrabalhoDaPessoaAction, desativarUsuarioAction } from "./desativar-usuario.actions";

const executeMock = jest.fn();

jest.mock("@/main/usuarios.factory", () => ({
  makeDesativarUsuario: () => ({ execute: executeMock }),
  makeContarTrabalhoDaPessoa: () => ({ execute: executeMock }),
}));
jest.mock("next/cache", () => ({ revalidatePath: jest.fn() }));

const ID = "11111111-1111-4111-8111-111111111111";

describe("desativarUsuarioAction (integração)", () => {
  beforeEach(() => {
    executeMock.mockReset();
    jest.mocked(revalidatePath).mockClear();
  });

  it("devolve VALIDATION_ERROR sem chamar o caso de uso quando o id não é UUID", async () => {
    const resultado = await desativarUsuarioAction({ usuarioId: "nao-uuid" });

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.error.code).toBe("VALIDATION_ERROR");
    expect(executeMock).not.toHaveBeenCalled();
  });

  it("aceita o id do seed local, UUID válido no banco mas fora do padrão RFC", async () => {
    executeMock.mockResolvedValue(ok(undefined));
    const idDoSeed = "33333333-3333-3333-3333-333333333333";

    expect((await desativarUsuarioAction({ usuarioId: idDoSeed })).ok).toBe(true);
    expect(executeMock).toHaveBeenCalledWith({ usuarioId: idDoSeed });
  });

  it("devolve sucesso quando o caso de uso desativa", async () => {
    executeMock.mockResolvedValue(ok(undefined));

    expect((await desativarUsuarioAction({ usuarioId: ID })).ok).toBe(true);
    expect(executeMock).toHaveBeenCalledWith({ usuarioId: ID });
  });

  it("na falha parcial devolve o erro e atualiza a lista, que passa a mostrar a pendência", async () => {
    executeMock.mockResolvedValue(err(new EstadoInconsistenteError("Ficou pendente.", ID)));

    const resultado = await desativarUsuarioAction({ usuarioId: ID });

    expect(!resultado.ok && resultado.error.code).toBe("INCONSISTENT_STATE");
    expect(revalidatePath).toHaveBeenCalledWith("/admin/usuarios");
  });

  it("devolve o erro do caso de uso (ex.: Forbidden)", async () => {
    executeMock.mockResolvedValue(err(new ForbiddenError("Só Admin desativa usuários.")));

    const resultado = await desativarUsuarioAction({ usuarioId: ID });

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.error.code).toBe("FORBIDDEN");
  });
});

describe("contarTrabalhoDaPessoaAction (integração)", () => {
  beforeEach(() => executeMock.mockReset());

  it("valida o id e devolve as contagens", async () => {
    const contagens = { clientesSoltos: 1, atendimentosDevolvidos: 0 };
    executeMock.mockResolvedValue(ok(contagens));

    const invalido = await contarTrabalhoDaPessoaAction({ usuarioId: "x" });
    expect(!invalido.ok && invalido.error.code).toBe("VALIDATION_ERROR");
    expect(await contarTrabalhoDaPessoaAction({ usuarioId: ID })).toEqual({
      ok: true,
      data: contagens,
    });
  });
});
