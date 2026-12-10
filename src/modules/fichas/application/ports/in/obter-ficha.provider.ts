import type { FichaDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface ObterFichaPort {
  execute(fichaId: string): Promise<Result<FichaDto, AppError>>;
}
