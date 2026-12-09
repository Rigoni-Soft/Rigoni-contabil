import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface ContarNotificacoesNaoVistasPort {
  execute(): Promise<Result<number, AppError>>;
}
