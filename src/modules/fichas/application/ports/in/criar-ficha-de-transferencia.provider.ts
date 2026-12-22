import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type CriarFichaDeTransferenciaInput = { cnpj: string };
export type CriarFichaDeTransferenciaOutput = { id: string };

export interface CriarFichaDeTransferenciaPort {
  execute(
    input: CriarFichaDeTransferenciaInput,
  ): Promise<Result<CriarFichaDeTransferenciaOutput, AppError>>;
}
