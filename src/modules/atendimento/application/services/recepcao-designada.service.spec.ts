import type { SetoresProvider } from "@/modules/atendimento/application/ports/out/setores.provider";
import type { SetorOferecido } from "@/modules/atendimento/domain/value-objects/setor-oferecido.vo";
import { PersistenciaError } from "@/shared/errors/persistencia.error";
import { err, ok } from "@/shared/kernel/result";

import { recepcaoDesignada } from "./recepcao-designada.service";

const setor = (slug: string, recepcao: boolean): SetorOferecido => ({
  slug,
  nome: slug,
  recepcao,
});

const provedorCom = (ativos: SetorOferecido[]): SetoresProvider => ({
  ativos: async () => ok(ativos),
  rotulos: async () => ok({}),
});

describe("recepcaoDesignada", () => {
  it("devolve o slug do Setor marcado como recepção", async () => {
    const resultado = await recepcaoDesignada(
      provedorCom([setor("financeiro", false), setor("atendimento", true)]),
    );

    expect(resultado).toEqual(ok("atendimento"));
  });

  it("devolve null quando nenhum Setor ativo é a recepção", async () => {
    const resultado = await recepcaoDesignada(provedorCom([setor("financeiro", false)]));

    expect(resultado).toEqual(ok(null));
  });

  it("repassa o erro da leitura dos Setores", async () => {
    const falha = err(new PersistenciaError("falhou"));
    const provedor: SetoresProvider = {
      ativos: async () => falha,
      rotulos: async () => ok({}),
    };

    expect(await recepcaoDesignada(provedor)).toBe(falha);
  });
});
