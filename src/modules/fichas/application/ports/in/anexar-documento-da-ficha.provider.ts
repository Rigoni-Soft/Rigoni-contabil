import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type AnexarDocumentoDaFichaInput = {
  fichaId: string;
  categoria: string;
  socioRef?: string;
  rotulo?: string;
  arquivo: File;
};

export type AnexarDocumentoDaFichaOutput = { id: string; versao: number };

export interface AnexarDocumentoDaFichaPort {
  execute(
    input: AnexarDocumentoDaFichaInput,
  ): Promise<Result<AnexarDocumentoDaFichaOutput, AppError>>;
}
