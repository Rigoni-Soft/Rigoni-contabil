import type { ListarSetoresPort } from "@/modules/setores/application/ports/in/listar-setores.provider";
import type {
  AtorDaSessaoDto,
  SessaoPort,
} from "@/modules/setores/application/ports/out/sessao.provider";
import { ListarSetoresDaNavegacao } from "@/modules/setores/application/use-cases/listar-setores-da-navegacao.use-case";
import { PersistenciaError } from "@/shared/errors/persistencia.error";
import { err, ok } from "@/shared/kernel/result";

const listagem: ListarSetoresPort = {
  execute: async () =>
    ok({
      rotulos: {},
      ativos: [
        { slug: "administrativo", nome: "Administrativo", recepcao: false },
        { slug: "rh", nome: "RH", recepcao: false },
        { slug: "simples_nacional", nome: "Simples Nacional", recepcao: true },
      ],
      recepcao: "simples_nacional",
    }),
};

const sessaoDe = (ator: AtorDaSessaoDto | null): SessaoPort => ({
  usuarioAtual: async () => ator,
});

describe("ListarSetoresDaNavegacao", () => {
  it("Admin vê todos os Setores ativos, inclusive o ADM", async () => {
    const setores = await new ListarSetoresDaNavegacao(
      listagem,
      sessaoDe({ papel: "admin", setor: "rh" }),
    ).execute();

    expect(setores).toEqual([
      { slug: "administrativo", nome: "Administrativo" },
      { slug: "rh", nome: "RH" },
      { slug: "simples_nacional", nome: "Simples Nacional" },
    ]);
  });

  it.each(["lider_setor", "funcionario"])("%s vê só o próprio Setor", async (papel) => {
    const setores = await new ListarSetoresDaNavegacao(
      listagem,
      sessaoDe({ papel, setor: "rh" }),
    ).execute();

    expect(setores).toEqual([{ slug: "rh", nome: "RH" }]);
  });

  it("sem sessão, a navegação fica vazia e a lista de Setores nem é lida", async () => {
    const leitura = jest.fn(listagem.execute);

    expect(
      await new ListarSetoresDaNavegacao({ execute: leitura }, sessaoDe(null)).execute(),
    ).toEqual([]);
    expect(leitura).not.toHaveBeenCalled();
  });

  it("sem leitura dos Setores, a navegação fica vazia", async () => {
    const semLeitura: ListarSetoresPort = {
      execute: async () => err(new PersistenciaError("sem leitura")),
    };

    expect(
      await new ListarSetoresDaNavegacao(
        semLeitura,
        sessaoDe({ papel: "admin", setor: "rh" }),
      ).execute(),
    ).toEqual([]);
  });
});
