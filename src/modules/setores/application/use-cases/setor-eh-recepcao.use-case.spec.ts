import type { ListarSetoresPort } from "@/modules/setores/application/ports/in/listar-setores.provider";
import { SetorEhRecepcao } from "@/modules/setores/application/use-cases/setor-eh-recepcao.use-case";
import { PersistenciaError } from "@/shared/errors/persistencia.error";
import { err, ok } from "@/shared/kernel/result";

const comRecepcao = (recepcao: string | null): ListarSetoresPort => ({
  execute: async () => ok({ rotulos: {}, ativos: [], recepcao }),
});

describe("SetorEhRecepcao", () => {
  it("é verdadeiro para o Setor designado como recepção", async () => {
    expect(await new SetorEhRecepcao(comRecepcao("recepcao")).execute("recepcao")).toBe(true);
  });

  it("é falso para outro Setor", async () => {
    expect(await new SetorEhRecepcao(comRecepcao("recepcao")).execute("rh")).toBe(false);
  });

  it("é falso para todo Setor quando não há recepção designada", async () => {
    expect(await new SetorEhRecepcao(comRecepcao(null)).execute("rh")).toBe(false);
  });

  it("falha fechada: sem leitura dos Setores, trata como recepção", async () => {
    const semLeitura: ListarSetoresPort = {
      execute: async () => err(new PersistenciaError("sem leitura")),
    };

    expect(await new SetorEhRecepcao(semLeitura).execute("rh")).toBe(true);
  });
});
