import type { AppError } from "@/shared/errors/app.error";
import type { DadosDosPassos } from "@/shared/kernel/minimos-da-ficha";
import type { Result } from "@/shared/kernel/result";

export type DadosAtuaisDoClienteDto = {
  id: string;
  empresa: string;
  cnpj: string;
  regime: string;
  dados: DadosDosPassos;
};

export interface LeitorDoClientePort {
  ler(clienteId: string): Promise<Result<DadosAtuaisDoClienteDto | null, AppError>>;
}
