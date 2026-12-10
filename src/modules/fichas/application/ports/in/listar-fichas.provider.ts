import type {
  FichaResumoDto,
  FiltroDeFichasDto,
} from "@/modules/fichas/application/dtos/ficha.dto";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface ListarFichasPort {
  execute(filtro: FiltroDeFichasDto): Promise<Result<FichaResumoDto[], AppError>>;
}
