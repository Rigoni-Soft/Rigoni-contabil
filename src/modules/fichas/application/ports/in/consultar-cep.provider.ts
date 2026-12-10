import type { EnderecoPorCepDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface ConsultarCepPort {
  execute(cep: string): Promise<Result<EnderecoPorCepDto, AppError>>;
}
