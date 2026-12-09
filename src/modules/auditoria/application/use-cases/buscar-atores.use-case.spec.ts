import type { AtorEncontradoDto } from "@/modules/auditoria/application/dtos/ator-encontrado.dto";
import type { BuscaDeAtoresPort } from "@/modules/auditoria/application/ports/out/busca-de-atores.provider";
import type { SessaoPort } from "@/modules/auditoria/application/ports/out/sessao.provider";
import { PersistenciaError } from "@/shared/errors/persistencia.error";
import { ATOR_DE_SISTEMA_ID } from "@/shared/kernel/ator-de-sistema";
import { err, ok } from "@/shared/kernel/result";

import { BuscarAtores } from "./buscar-atores.use-case";

const ANA: AtorEncontradoDto = {
  id: "11111111-1111-1111-1111-111111111111",
  nome: "Ana Souza",
  setor: "contabil",
  papel: "funcionario",
};

function montar(papel: string | null = "admin") {
  const termos: string[] = [];
  const busca: BuscaDeAtoresPort = {
    buscar: async (termo) => {
      termos.push(termo);
      return ok({ atores: [ANA], temMais: false });
    },
  };
  const sessao: SessaoPort = {
    usuarioAtual: async () => (papel ? { id: "admin-1", papel } : null),
  };
  return { caso: new BuscarAtores(busca, sessao), termos };
}

describe("BuscarAtores", () => {
  it("Admin recebe os atores que a busca encontrou", async () => {
    const { caso, termos } = montar();

    const resultado = await caso.execute("  ana  ");

    expect(resultado).toEqual(ok({ atores: [ANA], temMais: false }));
    expect(termos).toEqual(["ana"]);
  });

  it.each(["", "a", "an", "  an  ", "   "])(
    "abaixo de 3 caracteres (%j) devolve vazio sem consultar",
    async (termo) => {
      const { caso, termos } = montar();

      expect(await caso.execute(termo)).toEqual(ok({ atores: [], temMais: false }));
      expect(termos).toEqual([]);
    },
  );

  it.each([["funcionario"], ["lider_setor"], [null]])(
    "nega a busca a quem não é Admin (papel %s)",
    async (papel) => {
      const { caso, termos } = montar(papel);

      const resultado = await caso.execute("ana");

      expect(resultado.ok).toBe(false);
      expect(termos).toEqual([]);
    },
  );

  it.each(["sis", "SISTEMA"])(
    "oferece o ator de sistema quando o termo (%s) casa com 'Sistema'",
    async (termo) => {
      const resultado = await montar().caso.execute(termo);

      const sistema = { id: ATOR_DE_SISTEMA_ID, nome: "Sistema" };
      expect(resultado).toEqual(ok({ atores: [sistema, ANA], temMais: false }));
    },
  );

  it("propaga a falha da busca", async () => {
    const busca: BuscaDeAtoresPort = { buscar: async () => err(new PersistenciaError("caiu")) };
    const sessao: SessaoPort = { usuarioAtual: async () => ({ id: "a", papel: "admin" }) };

    expect((await new BuscarAtores(busca, sessao).execute("ana")).ok).toBe(false);
  });
});
