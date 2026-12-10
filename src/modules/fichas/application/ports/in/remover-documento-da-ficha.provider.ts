import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type RemoverDocumentoDaFichaInput = { fichaId: string; documentoId: string };

export interface RemoverDocumentoDaFichaPort {
  execute(input: RemoverDocumentoDaFichaInput): Promise<Result<void, AppError>>;
}
