import type { DocumentoDaFichaDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type NovoDocumentoDaFicha = {
  id: string;
  fichaId: string;
  categoria: string;
  socioRef: string | null;
  rotulo: string | null;
  caminho: string;
  nomeDoArquivo: string;
  tipoMime: string;
  tamanhoEmBytes: number;
};

export interface DocumentoDaFichaRepository {
  listar(fichaId: string): Promise<Result<DocumentoDaFichaDto[], AppError>>;
  registrar(documento: NovoDocumentoDaFicha): Promise<Result<{ versao: number }, AppError>>;
  remover(documentoId: string): Promise<Result<{ caminho: string }, AppError>>;
}
