import type { ResolverNomesDeAtoresPort } from "@/modules/usuarios/application/ports/in/resolver-nomes-de-atores.provider";
import type { NomesDeAtoresRepository } from "@/modules/usuarios/application/ports/out/nomes-de-atores.repository";
import type { AppError } from "@/shared/errors/app.error";
import { ATOR_DE_SISTEMA_ID } from "@/shared/kernel/ator-de-sistema";
import { ok, type Result } from "@/shared/kernel/result";
import { UUID_REGEX } from "@/shared/kernel/uuid";

const ROTULO_ATOR_DE_SISTEMA = "Sistema";
const ROTULO_ATOR_REMOVIDO = "Usuário removido";

export class ResolverNomesDeAtores implements ResolverNomesDeAtoresPort {
  constructor(private readonly usuarios: NomesDeAtoresRepository) {}

  async execute(ids: readonly string[]): Promise<Result<Record<string, string>, AppError>> {
    const unicos = [...new Set(ids)];
    const aConsultar = unicos.filter((id) => id !== ATOR_DE_SISTEMA_ID && UUID_REGEX.test(id));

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
