import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface MarcarNotificacaoVistaPort {
  execute(notificacaoId: string): Promise<Result<void, AppError>>;
}
