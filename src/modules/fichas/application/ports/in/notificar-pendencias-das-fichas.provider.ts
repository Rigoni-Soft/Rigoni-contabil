import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type PendenciasNotificadasDto = {
  pendentes: number;
  links: number;
  prazos: number;
  falhas: number;
};

export interface NotificarPendenciasDasFichasPort {
  execute(): Promise<Result<PendenciasNotificadasDto, AppError>>;
}
