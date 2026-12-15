import type { AppError } from "@/shared/errors/app.error";
import type { DadosDosPassos } from "@/shared/kernel/minimos-da-ficha";
import type { Result } from "@/shared/kernel/result";

export type DadosAtuaisDoClienteDto = {
  id: string;
  empresa: string;
  cnpj: string;
  regime: string;
  /** Os dados da Ficha do Cliente na forma dos passos da Ficha. Sem `valores` para quem não os vê. */
  dados: DadosDosPassos;
};

export interface LeitorDoClientePort {
  /** Devolve null quando o Cliente não existe ou o ator não o lê. */
  ler(clienteId: string): Promise<Result<DadosAtuaisDoClienteDto | null, AppError>>;
}
