import type { ClienteDoSocietarioDto } from "@/modules/clientes/application/ports/out/cliente-query.provider";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface ConsultarClienteDoSocietarioPort {
  execute(clienteId: string): Promise<Result<ClienteDoSocietarioDto | null, AppError>>;
}
