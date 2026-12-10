import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type DadosAtuaisDoClienteDto = {
  id: string;
  empresa: string;
  cnpj: string;
  regime: string;
  dados: Record<string, unknown>;
};

export interface LeitorDoClientePort {
  ler(clienteId: string): Promise<Result<DadosAtuaisDoClienteDto | null, AppError>>;
}
