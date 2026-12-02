import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface NomesDeAtoresRepository {
  listarNomesPorIds(ids: readonly string[]): Promise<Result<Map<string, string>, AppError>>;
}
