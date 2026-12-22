import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type CriarFichaDeAlteracaoInput = { clienteId: string; reativar?: boolean };
export type CriarFichaDeAlteracaoOutput = { id: string };

export interface CriarFichaDeAlteracaoPort {
  execute(
    input: CriarFichaDeAlteracaoInput,
  ): Promise<Result<CriarFichaDeAlteracaoOutput, AppError>>;
}
