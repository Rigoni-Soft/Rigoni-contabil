import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type SalvarPassoDaFichaInput = {
  fichaId: string;
  passo: string;
  dados: Record<string, unknown>;
};

export type SalvarPassoDaFichaOutput = { pendenciasParaEnviar: string[] };

export interface SalvarPassoDaFichaPort {
  execute(input: SalvarPassoDaFichaInput): Promise<Result<SalvarPassoDaFichaOutput, AppError>>;
}
