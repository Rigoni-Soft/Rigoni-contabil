import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface CancelarFichasAbandonadasPort {
  execute(): Promise<Result<{ canceladas: number }, AppError>>;
}
