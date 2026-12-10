import type { DocumentosDaFichaDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface ListarDocumentosDaFichaPort {
  execute(fichaId: string): Promise<Result<DocumentosDaFichaDto, AppError>>;
}
