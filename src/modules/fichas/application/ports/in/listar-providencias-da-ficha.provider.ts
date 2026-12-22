import type { ProvidenciasDaFichaDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface ListarProvidenciasDaFichaPort {
  execute(fichaId: string): Promise<Result<ProvidenciasDaFichaDto, AppError>>;
}
