import type { DelegavelDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface ListarDelegaveisDaFichaPort {
  execute(fichaId: string): Promise<Result<DelegavelDto[], AppError>>;
}
