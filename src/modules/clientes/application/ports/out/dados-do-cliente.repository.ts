import type { ContatoProps } from "@/modules/clientes/domain/value-objects/contato.vo";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type DadosDoCliente = { empresa: string; cnpj: string; email: string | null };

export type DadosDoClienteDto = DadosDoCliente & {
  id: string;
  regime: string;
  contatos: ContatoProps[];
};

export interface DadosDoClienteRepository {
  buscar(clienteId: string): Promise<Result<DadosDoClienteDto | null, AppError>>;
  editar(clienteId: string, dados: DadosDoCliente): Promise<Result<void, AppError>>;
}
