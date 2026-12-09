import type { DadosDoClienteDto } from "@/modules/clientes/application/dtos/dados-do-cliente.dto";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface ConsultarDadosDoClientePort {
  execute(clienteId: string): Promise<Result<DadosDoClienteDto | null, AppError>>;
}
