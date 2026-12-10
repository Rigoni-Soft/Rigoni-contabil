import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type FichaConcluidaDto = {
  fichaId: string;
  tipo: string;
  passos: Record<string, Record<string, unknown>>;
};

export interface AplicadorDeFichaNoClientePort {
  aplicar(ficha: FichaConcluidaDto): Promise<Result<{ clienteId: string }, AppError>>;
}
