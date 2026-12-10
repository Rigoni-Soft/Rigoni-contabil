import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type EnviarFichaInput = { fichaId: string };

export interface EnviarFichaPort {
  execute(input: EnviarFichaInput): Promise<Result<void, AppError>>;
}
