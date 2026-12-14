import type { FichaDoProspectDto } from "@/modules/fichas/application/dtos/prospect.dto";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface AbrirLinkDoProspectPort {
  execute(token: string): Promise<Result<FichaDoProspectDto, AppError>>;
}
