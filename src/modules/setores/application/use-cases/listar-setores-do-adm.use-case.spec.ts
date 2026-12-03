import type { SetoresDoAdmRepository } from "@/modules/setores/application/ports/out/setor.repository";
import type { AppError } from "@/shared/errors/app.error";
import { PersistenciaError } from "@/shared/errors/persistencia.error";
import { err, ok, type Result } from "@/shared/kernel/result";

import { ListarSetoresDoAdm } from "./listar-setores-do-adm.use-case";

type Linhas = Awaited<ReturnType<SetoresDoAdmRepository["listarComPessoas"]>>;

const LINHAS = ok([
  { slug: "rh", nome: "RH", ativo: true, recepcao: false, lider: null, pessoasAtivas: 0 },
  {
    slug: "contabil",
    nome: "Contábil",
    ativo: false,
    recepcao: false,
    lider: "Líder de Teste",
    pessoasAtivas: 2,
  },
]);

const registrados: string[] = [];

function montar(
  ator: { papel: string; setor: string } | null,
  linhas: Result<unknown, AppError> = LINHAS,
) {
  const listarComPessoas = jest.fn(async () => linhas as Linhas);
  const listar = new ListarSetoresDoAdm(
    { listarComPessoas },
    { usuarioAtual: async () => ator },
    { registrar: (mensagem) => registrados.push(mensagem) },
  );
  return { listar, listarComPessoas };
}

describe("ListarSetoresDoAdm", () => {
  beforeEach(() => registrados.splice(0));

  it("devolve ativos e inativos em ordem alfabética para o ADM", async () => {
    const { listar } = montar({ papel: "funcionario", setor: "administrativo" });

    const resultado = await listar.execute();

    expect(resultado.ok && resultado.value.map((s) => s.slug)).toEqual(["contabil", "rh"]);
  });

  it.each([
    ["sem sessão", null],
    ["Admin", { papel: "admin", setor: "administrativo" }],
    ["Líder de outro Setor", { papel: "lider_setor", setor: "rh" }],
  ])("recusa %s sem ler o banco", async (_quem, ator) => {
    const { listar, listarComPessoas } = montar(ator);

    const resultado = await listar.execute();

    expect(!resultado.ok && resultado.error.code).toBe("FORBIDDEN");
    expect(listarComPessoas).not.toHaveBeenCalled();
  });

  it("registra e devolve a falha de leitura", async () => {
    const { listar } = montar(
      { papel: "lider_setor", setor: "administrativo" },
      err(new PersistenciaError("caiu")),
    );

    const resultado = await listar.execute();

    expect(resultado.ok).toBe(false);
    expect(registrados).toHaveLength(1);
  });
});
