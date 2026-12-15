import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type FichaConcluidaDto = {
  fichaId: string;
  tipo: string;
  cnpj: string;
  atorId: string;
};

export interface AplicadorDeFichaNoClientePort {
  aplicar(ficha: FichaConcluidaDto): Promise<Result<{ clienteId: string }, AppError>>;
}
