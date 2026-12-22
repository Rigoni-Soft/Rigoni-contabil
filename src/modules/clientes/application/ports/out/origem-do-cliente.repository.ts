import type { OrigemDoClienteDto } from "@/modules/clientes/application/dtos/origem-do-cliente.dto";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface OrigemDoClienteRepository {
  obter(clienteId: string): Promise<Result<OrigemDoClienteDto | null, AppError>>;
}
