import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type EditarDadosDoClienteInput = {
  clienteId: string;
  empresa: string;
  cnpj: string;
  email: string;
};

export interface EditarDadosDoClientePort {
  execute(input: EditarDadosDoClienteInput): Promise<Result<void, AppError>>;
}
