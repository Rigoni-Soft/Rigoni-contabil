import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type DadosDoCliente = { empresa: string; cnpj: string; email: string | null };

export interface DadosDoClienteRepository {
  editar(clienteId: string, dados: DadosDoCliente): Promise<Result<void, AppError>>;
}
