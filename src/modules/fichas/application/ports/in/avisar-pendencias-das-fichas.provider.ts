import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type PendenciasAvisadasDto = { links: number; prazos: number; falhas: number };

export interface AvisarPendenciasDasFichasPort {
  execute(): Promise<Result<PendenciasAvisadasDto, AppError>>;
}
