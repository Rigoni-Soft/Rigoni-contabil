import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface ExpurgarFichasCanceladasPort {
  execute(): Promise<Result<{ expurgadas: number; falhas: number }, AppError>>;
}
