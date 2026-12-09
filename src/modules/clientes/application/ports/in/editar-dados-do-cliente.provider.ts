import type { DadosDoCliente } from "@/modules/clientes/application/dtos/dados-do-cliente.dto";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type EditarDadosDoClienteInput = {
  clienteId: string;
  empresa: string;
  cnpj: string;
  email: string;
  lido: DadosDoCliente;
};

export interface EditarDadosDoClientePort {
  execute(input: EditarDadosDoClienteInput): Promise<Result<DadosDoCliente, AppError>>;
}
