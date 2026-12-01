import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface NomesDeAtoresPort {
  /** id do ator → nome de identificação (já com os rótulos de sistema e de ausente). */
  resolver(ids: readonly string[]): Promise<Result<Record<string, string>, AppError>>;
}
