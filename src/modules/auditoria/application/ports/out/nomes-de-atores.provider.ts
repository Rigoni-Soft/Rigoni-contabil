import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface NomesDeAtoresPort {
  resolver(ids: readonly string[]): Promise<Result<Record<string, string>, AppError>>;
}
