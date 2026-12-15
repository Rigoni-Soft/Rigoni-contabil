import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type ConcluirFichaInput = { fichaId: string; cnpj: string };
export type ConcluirFichaOutput = { clienteId: string };

export interface ConcluirFichaPort {
  execute(input: ConcluirFichaInput): Promise<Result<ConcluirFichaOutput, AppError>>;
}
