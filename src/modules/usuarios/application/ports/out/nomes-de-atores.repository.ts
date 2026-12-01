import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface NomesDeAtoresRepository {
  /** Uma leitura só: id → nome do perfil (ativo ou desativado). Ids sem perfil ficam de fora. */
  listarNomesPorIds(ids: readonly string[]): Promise<Result<Map<string, string>, AppError>>;
}
