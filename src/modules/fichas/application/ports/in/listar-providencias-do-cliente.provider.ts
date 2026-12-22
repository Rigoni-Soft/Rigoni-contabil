import type { ProvidenciaDoClienteDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface ListarProvidenciasDoClientePort {
  execute(clienteId: string): Promise<Result<ProvidenciaDoClienteDto[], AppError>>;
}
