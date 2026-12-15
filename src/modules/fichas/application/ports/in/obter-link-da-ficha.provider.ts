import type { LinkDaFichaDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface ObterLinkDaFichaPort {
  execute(fichaId: string): Promise<Result<LinkDaFichaDto | null, AppError>>;
}
