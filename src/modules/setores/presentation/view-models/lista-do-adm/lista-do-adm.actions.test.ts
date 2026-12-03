import { ListarSetoresDoAdm } from "@/modules/setores/application/use-cases/listar-setores-do-adm.use-case";
import { ok } from "@/shared/kernel/result";

import { listarSetoresDoAdmAction } from "./lista-do-adm.actions";

const SETOR = {
  slug: "rh",
  nome: "RH",
  ativo: true,
  recepcao: false,
  lider: null,
  pessoasAtivas: 0,
};

let mockAtor: { papel: string; setor: string } | null;

jest.mock("@/main/setores.factory", () => ({
  makeListarSetoresDoAdm: async () =>
    new ListarSetoresDoAdm(
      { listarComPessoas: async () => ok([SETOR]) },
      { usuarioAtual: async () => mockAtor },
      { registrar: () => undefined },
    ),
}));

describe("listarSetoresDoAdmAction (integração)", () => {
  it("devolve a lista a quem é do ADM", async () => {
    mockAtor = { papel: "funcionario", setor: "administrativo" };

    expect(await listarSetoresDoAdmAction()).toEqual({ ok: true, data: [SETOR] });
  });

  it.each([
    ["sem sessão", null],
    ["a quem não é do ADM", { papel: "lider_setor", setor: "rh" }],
  ])("devolve FORBIDDEN %s", async (_quem, ator) => {
    mockAtor = ator;

    const resultado = await listarSetoresDoAdmAction();

    expect(!resultado.ok && resultado.error.code).toBe("FORBIDDEN");
  });
});
