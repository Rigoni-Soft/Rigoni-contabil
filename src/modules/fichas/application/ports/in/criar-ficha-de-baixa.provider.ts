import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type CriarFichaDeBaixaInput = { clienteId: string };
export type CriarFichaDeBaixaOutput = { id: string };

export interface CriarFichaDeBaixaPort {
  execute(input: CriarFichaDeBaixaInput): Promise<Result<CriarFichaDeBaixaOutput, AppError>>;
}
