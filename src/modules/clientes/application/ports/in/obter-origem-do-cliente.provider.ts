import type { OrigemDoClienteDto } from "@/modules/clientes/application/dtos/origem-do-cliente.dto";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface ObterOrigemDoClientePort {
  /** Devolve null quando o Cliente nasceu antes das Fichas ou o ator não o lê. */
  execute(clienteId: string): Promise<Result<OrigemDoClienteDto | null, AppError>>;
}
