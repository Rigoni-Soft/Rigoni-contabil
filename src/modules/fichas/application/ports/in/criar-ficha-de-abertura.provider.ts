import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type CriarFichaDeAberturaOutput = { id: string };

export interface CriarFichaDeAberturaPort {
  execute(): Promise<Result<CriarFichaDeAberturaOutput, AppError>>;
}
