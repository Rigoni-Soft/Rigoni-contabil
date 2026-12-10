import type { EnderecoPorCepDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface ConsultorDeCepPort {
  consultar(cep: string): Promise<Result<EnderecoPorCepDto, AppError>>;
}
