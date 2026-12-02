import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { err, ok } from "@/shared/kernel/result";

import { listarSetoresDoAdmAction } from "./lista-do-adm.actions";

const executeMock = jest.fn();

jest.mock("@/main/setores.factory", () => ({
  makeListarSetoresDoAdm: async () => ({ execute: executeMock }),
}));

const SETOR = {
  slug: "rh",
  nome: "RH",
  ativo: true,
  recepcao: false,
  lider: null,
  pessoasAtivas: 0,
};

describe("listarSetoresDoAdmAction (integração)", () => {
  it("devolve a lista lida pelo caso de uso", async () => {
    executeMock.mockResolvedValue(ok([SETOR]));

    expect(await listarSetoresDoAdmAction()).toEqual({ ok: true, data: [SETOR] });
  });

  it("devolve FORBIDDEN a quem não é do ADM", async () => {
    executeMock.mockResolvedValue(err(new ForbiddenError("Só o setor Administrativo.")));

    const resultado = await listarSetoresDoAdmAction();

    expect(!resultado.ok && resultado.error.code).toBe("FORBIDDEN");
  });
});
