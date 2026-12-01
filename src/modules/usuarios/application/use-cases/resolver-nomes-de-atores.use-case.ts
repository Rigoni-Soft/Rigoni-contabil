import type { ResolverNomesDeAtoresPort } from "@/modules/usuarios/application/ports/in/resolver-nomes-de-atores.provider";
import type { NomesDeAtoresRepository } from "@/modules/usuarios/application/ports/out/nomes-de-atores.repository";
import type { AppError } from "@/shared/errors/app.error";
import { ATOR_DE_SISTEMA_ID } from "@/shared/kernel/ator-de-sistema";
import { ok, type Result } from "@/shared/kernel/result";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const ROTULO_ATOR_DE_SISTEMA = "Sistema";
export const ROTULO_ATOR_REMOVIDO = "Usuário removido";

export class ResolverNomesDeAtores implements ResolverNomesDeAtoresPort {
  constructor(private readonly usuarios: NomesDeAtoresRepository) {}

  async execute(ids: readonly string[]): Promise<Result<Record<string, string>, AppError>> {
    const unicos = [...new Set(ids)];
    const aConsultar = unicos.filter((id) => id !== ATOR_DE_SISTEMA_ID && UUID.test(id));

    const lidos = await this.ler(aConsultar);
    if (!lidos.ok) return lidos;
    const nomes = lidos.value;

    return ok(
      Object.fromEntries(
        unicos.map((id) => [
          id,
          id === ATOR_DE_SISTEMA_ID
            ? ROTULO_ATOR_DE_SISTEMA
            : (nomes.get(id) ?? ROTULO_ATOR_REMOVIDO),
        ]),
      ),
    );
  }

  private async ler(ids: string[]): Promise<Result<Map<string, string>, AppError>> {
    if (ids.length === 0) return ok(new Map());
    return this.usuarios.listarNomesPorIds(ids);
  }
}
