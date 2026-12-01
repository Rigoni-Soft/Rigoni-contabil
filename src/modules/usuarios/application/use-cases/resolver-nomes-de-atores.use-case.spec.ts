import type { NomesDeAtoresRepository } from "@/modules/usuarios/application/ports/out/nomes-de-atores.repository";
import { PersistenciaError } from "@/shared/errors/persistencia.error";
import { ATOR_DE_SISTEMA_ID } from "@/shared/kernel/ator-de-sistema";
import { err, ok } from "@/shared/kernel/result";

import { ResolverNomesDeAtores } from "./resolver-nomes-de-atores.use-case";

const ATIVO = "11111111-1111-1111-1111-111111111111";
const DESATIVADO = "22222222-2222-2222-2222-222222222222";
const AUSENTE = "33333333-3333-3333-3333-333333333333";

function montar(nomes: Record<string, string>) {
  const consultas: string[][] = [];
  const usuarios = {
    listarNomesPorIds: async (ids: string[]) => {
      consultas.push(ids);
      return ok(new Map(ids.filter((id) => id in nomes).map((id) => [id, nomes[id]])));
    },
  } as unknown as NomesDeAtoresRepository;
  return { caso: new ResolverNomesDeAtores(usuarios), consultas };
}

describe("ResolverNomesDeAtores", () => {
  const nomes = { [ATIVO]: "Ana Ativa", [DESATIVADO]: "Davi Desativado" };

  it.each([
    ["perfil ativo", ATIVO, "Ana Ativa"],
    ["perfil desativado (a conta nunca é apagada)", DESATIVADO, "Davi Desativado"],
    ["ator de sistema", ATOR_DE_SISTEMA_ID, "Sistema"],
    ["perfil não encontrado, nunca o UUID", AUSENTE, "Usuário removido"],
    ["id que nem é UUID", "nao-e-uuid", "Usuário removido"],
  ])("%s", async (_caso, id, esperado) => {
    const resultado = await montar(nomes).caso.execute([id]);

    expect(resultado).toEqual(ok({ [id]: esperado }));
  });

  it("resolve o conjunto inteiro numa leitura só", async () => {
    const { caso, consultas } = montar(nomes);

    const resultado = await caso.execute([ATIVO, DESATIVADO, ATOR_DE_SISTEMA_ID, AUSENTE]);

    expect(resultado).toEqual(
      ok({
        [ATIVO]: "Ana Ativa",
        [DESATIVADO]: "Davi Desativado",
        [ATOR_DE_SISTEMA_ID]: "Sistema",
        [AUSENTE]: "Usuário removido",
      }),
    );
    expect(consultas).toHaveLength(1);
  });

  it("conjunto vazio devolve vazio sem consultar", async () => {
    const { caso, consultas } = montar(nomes);

    expect(await caso.execute([])).toEqual(ok({}));
    expect(consultas).toHaveLength(0);
  });

  it("só ator de sistema ou id inválido não consulta o banco", async () => {
    const { caso, consultas } = montar(nomes);

    await caso.execute([ATOR_DE_SISTEMA_ID, "nao-e-uuid"]);

    expect(consultas).toHaveLength(0);
  });

  it("ids repetidos são resolvidos uma vez", async () => {
    const { caso, consultas } = montar(nomes);

    const resultado = await caso.execute([ATIVO, ATIVO, ATIVO]);

    expect(resultado).toEqual(ok({ [ATIVO]: "Ana Ativa" }));
    expect(consultas).toEqual([[ATIVO]]);
  });

  it("propaga a falha da leitura", async () => {
    const usuarios = {
      listarNomesPorIds: async () => err(new PersistenciaError("caiu")),
    } as unknown as NomesDeAtoresRepository;

    const resultado = await new ResolverNomesDeAtores(usuarios).execute([ATIVO]);

    expect(resultado.ok).toBe(false);
  });
});
