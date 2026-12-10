import type { ConsultaDeCnpjDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface ConsultarCnpjPort {
  execute(cnpj: string): Promise<Result<ConsultaDeCnpjDto, AppError>>;
}
