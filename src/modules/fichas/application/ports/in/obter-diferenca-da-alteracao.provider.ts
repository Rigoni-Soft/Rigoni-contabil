import type { DiferencaDaAlteracaoDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface ObterDiferencaDaAlteracaoPort {
  execute(fichaId: string): Promise<Result<DiferencaDaAlteracaoDto, AppError>>;
}
