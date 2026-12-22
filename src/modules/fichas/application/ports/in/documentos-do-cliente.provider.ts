import type { DocumentoDoClienteDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type AnexarDocumentoDoClienteInput = {
  clienteId: string;
  categoria: string;
  socioRef?: string;
  rotulo?: string;
  arquivo: File;
  numeroDaAlteracao?: number;
  dataDaAlteracao?: string;
};

export interface AnexarDocumentoDoClientePort {
  execute(
    input: AnexarDocumentoDoClienteInput,
  ): Promise<Result<{ id: string; versao: number }, AppError>>;
}

export interface ListarDocumentosDoClientePort {
  execute(clienteId: string): Promise<Result<DocumentoDoClienteDto[], AppError>>;
  proximoNumeroDeAlteracao(clienteId: string): Promise<Result<number, AppError>>;
}

export interface ObterLinkDoDocumentoDoClientePort {
  execute(documentoId: string): Promise<Result<{ url: string }, AppError>>;
}
