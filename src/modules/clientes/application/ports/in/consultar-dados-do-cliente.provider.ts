import type { DadosDoClienteDto } from "@/modules/clientes/application/ports/out/dados-do-cliente.repository";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface ConsultarDadosDoClientePort {
  execute(clienteId: string): Promise<Result<DadosDoClienteDto | null, AppError>>;
}
