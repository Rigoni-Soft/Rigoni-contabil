import type { DocumentoDoClienteDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type NovoDocumentoDoCliente = {
  id: string;
  clienteId: string;
  categoria: string;
  socioRef: string | null;
  rotulo: string | null;
  caminho: string;
  nomeDoArquivo: string;
  tipoMime: string;
  tamanhoEmBytes: number;
  numeroDaAlteracao?: number;
  dataDaAlteracao?: string;
};

export interface DocumentoDoClienteRepository {
  /** Todas as versões que o ator lê, da mais antiga à mais nova. */
  listar(clienteId: string): Promise<Result<DocumentoDoClienteDto[], AppError>>;
  registrar(documento: NovoDocumentoDoCliente): Promise<Result<{ versao: number }, AppError>>;
  caminhoDe(documentoId: string): Promise<Result<string | null, AppError>>;
}
