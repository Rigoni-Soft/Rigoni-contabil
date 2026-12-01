import type { ListarSetoresPort } from "@/modules/setores/application/ports/in/listar-setores.provider";
import { ListarSetoresDaNavegacao } from "@/modules/setores/application/use-cases/listar-setores-da-navegacao.use-case";
import { PersistenciaError } from "@/shared/errors/persistencia.error";
import { err, ok } from "@/shared/kernel/result";

const listagem: ListarSetoresPort = {
  execute: async () =>
    ok({
      rotulos: {},
      ativos: [
        { slug: "rh", nome: "RH", recepcao: false },
        { slug: "simples_nacional", nome: "Simples Nacional", recepcao: true },
      ],
      recepcao: "simples_nacional",
    }),
};

describe("ListarSetoresDaNavegacao", () => {
  it("Admin vê todos os Setores ativos", async () => {
    const setores = await new ListarSetoresDaNavegacao(listagem).execute({
      papel: "admin",
      setor: "rh",
    });

    expect(setores).toEqual([
      { slug: "rh", nome: "RH" },
      { slug: "simples_nacional", nome: "Simples Nacional" },
    ]);
  });

  it.each(["lider_setor", "funcionario"])("%s vê só o próprio Setor", async (papel) => {
    const setores = await new ListarSetoresDaNavegacao(listagem).execute({ papel, setor: "rh" });

    expect(setores).toEqual([{ slug: "rh", nome: "RH" }]);
  });

  it("sem leitura dos Setores, a navegação fica vazia", async () => {
    const semLeitura: ListarSetoresPort = {
      execute: async () => err(new PersistenciaError("sem leitura")),
    };

    expect(
      await new ListarSetoresDaNavegacao(semLeitura).execute({ papel: "admin", setor: "rh" }),
    ).toEqual([]);
  });
});
