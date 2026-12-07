import type { AtorEncontradoDto } from "@/modules/auditoria/application/dtos/ator-encontrado.dto";
import type { RegistroAcaoDto } from "@/modules/auditoria/application/dtos/registro-acao.dto";
import type { RegistroAcaoFiltro } from "@/modules/auditoria/application/ports/out/registro-acao.repository";
import { BuscarAtores } from "@/modules/auditoria/application/use-cases/buscar-atores.use-case";
import { ListarRegistros } from "@/modules/auditoria/application/use-cases/listar-registros.use-case";
import { ok } from "@/shared/kernel/result";

import { buscarAtoresAction, listarRegistrosAction } from "./feed.actions";

const ANA: AtorEncontradoDto = {
  id: "11111111-1111-1111-1111-111111111111",
  nome: "Ana Souza",
  setor: "contabil",
  papel: "funcionario",
};

const REGISTRO: RegistroAcaoDto = {
  id: "1",
  ator: ANA.id,
  setor: "contabil",
  acao: "usuario.criar",
  alvo: "usuário x",
  resultado: "sucesso",
  dataHora: "2026-09-25T12:00:00.000Z",
};

let papel: string | null = "admin";
const termos: string[] = [];
const filtros: RegistroAcaoFiltro[] = [];

const sessaoFalsa = {
  usuarioAtual: async () => (papel ? { id: "quem-pede", papel } : null),
};

jest.mock("@/main/auditoria.factory", () => ({
  makeBuscarAtores: () =>
    new BuscarAtores(
      {
        buscar: async (termo) => {
          termos.push(termo);
          return ok({ atores: [ANA], temMais: false });
        },
      },
      sessaoFalsa,
    ),
  makeListarRegistros: () =>
    new ListarRegistros(
      {
        salvar: async () => ok(undefined),
        listar: async (filtro) => {
          filtros.push(filtro);
          return ok([REGISTRO]);
        },
      },
      sessaoFalsa,
      { resolver: async () => ok({ [ANA.id]: ANA.nome }) },
    ),
}));

beforeEach(() => {
  papel = "admin";
  termos.length = 0;
  filtros.length = 0;
});

const SEM_ACESSO: [string | null][] = [["funcionario"], ["lider_setor"], [null]];

describe("listarRegistrosAction (integração)", () => {
  it.each([
    [{ dataInicio: "não-é-data" }],
    [{ ator: "joão" }],
    [{ acao: "a".repeat(81) }],
    [{ alvo: "a".repeat(81) }],
  ])("devolve VALIDATION_ERROR sem consultar o repositório (%j)", async (input) => {
    const resultado = await listarRegistrosAction(input);

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.error.code).toBe("VALIDATION_ERROR");
    expect(filtros).toEqual([]);
  });

  it("Admin recebe os registros com o nome do ator, filtrados pelo id", async () => {
    const resultado = await listarRegistrosAction({ ator: ANA.id, setor: "contabil" });

    expect(resultado).toEqual({ ok: true, data: [{ ...REGISTRO, atorNome: "Ana Souza" }] });
    expect(filtros).toEqual([expect.objectContaining({ ator: ANA.id, setor: "contabil" })]);
  });

  it.each(SEM_ACESSO)("nega o feed a quem não é Admin (papel %s)", async (quem) => {
    papel = quem;

    const resultado = await listarRegistrosAction({});

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.error.code).toBe("FORBIDDEN");
    expect(filtros).toEqual([]);
  });
});

describe("buscarAtoresAction (integração)", () => {
  it("devolve VALIDATION_ERROR sem buscar quando o termo não é texto", async () => {
    const resultado = await buscarAtoresAction({ termo: 42 });

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.error.code).toBe("VALIDATION_ERROR");
    expect(termos).toEqual([]);
  });

  it("Admin recebe os atores, com o termo já aparado", async () => {
    const resultado = await buscarAtoresAction({ termo: "  ana " });

    expect(resultado).toEqual({ ok: true, data: { atores: [ANA], temMais: false } });
    expect(termos).toEqual(["ana"]);
  });

  it.each(SEM_ACESSO)("nega a busca a quem não é Admin (papel %s)", async (quem) => {
    papel = quem;

    const resultado = await buscarAtoresAction({ termo: "ana" });

    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.error.code).toBe("FORBIDDEN");
    expect(termos).toEqual([]);
  });
});
