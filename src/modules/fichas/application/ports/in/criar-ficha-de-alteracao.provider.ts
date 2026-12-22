import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

/** `reativar`: a Ficha já nasce limpando o fim da responsabilidade (Cliente baixado ou com baixa futura). */
export type CriarFichaDeAlteracaoInput = { clienteId: string; reativar?: boolean };
export type CriarFichaDeAlteracaoOutput = { id: string };

export interface CriarFichaDeAlteracaoPort {
  execute(
    input: CriarFichaDeAlteracaoInput,
  ): Promise<Result<CriarFichaDeAlteracaoOutput, AppError>>;
}
