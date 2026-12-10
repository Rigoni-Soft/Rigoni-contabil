import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import type { DocumentoDaFichaDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type {
  DocumentoDaFichaRepository,
  NovoDocumentoDaFicha,
} from "@/modules/fichas/application/ports/out/documento-da-ficha.repository";
import {
  COLUNAS_DO_DOCUMENTO_DA_FICHA,
  documentoDaFichaRowSchema,
} from "@/modules/fichas/infra/dtos/documento-da-ficha-row.dto";
import type { AppError } from "@/shared/errors/app.error";
import { ConflictError } from "@/shared/errors/conflict.error";
import { ConsultaError } from "@/shared/errors/consulta.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { PersistenciaError } from "@/shared/errors/persistencia.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { DOCUMENTOS_DA_FICHA_TAMANHO_RECUSADO } from "@/shared/kernel/documentos-da-ficha";
import { err, ok, type Result } from "@/shared/kernel/result";

const PG_SEM_PERMISSAO = "42501";
const PG_NAO_ENCONTRADO = "P0002";
const PG_ESTADO_INVALIDO = "55000";
const PG_VIOLACAO_DE_CHECK = "23514";
const PG_LIMITE_EXCEDIDO = "54000";
const PG_VIOLACAO_DE_UNICIDADE = "23505";

type ErroDoBanco = { code?: string; message: string };

function erroDaEscrita(error: ErroDoBanco): AppError {
  if (error.code === PG_SEM_PERMISSAO) {
    return new ForbiddenError("Você não pode fazer isso nos documentos da Ficha.");
  }
  if (error.code === PG_NAO_ENCONTRADO) return new NotFoundError("Documento não encontrado.");
  if (error.code === PG_ESTADO_INVALIDO) {
    return new ConflictError("Depois da confirmação o documento só ganha nova versão.");
  }
  if (error.code === PG_LIMITE_EXCEDIDO) {
    return new ValidationError(DOCUMENTOS_DA_FICHA_TAMANHO_RECUSADO);
  }
  if (error.code === PG_VIOLACAO_DE_CHECK) {
    return new ValidationError("Os dados do documento não são válidos.");
  }
  if (error.code === PG_VIOLACAO_DE_UNICIDADE) {
    return new ConflictError("Outro envio deste documento acabou de chegar. Tente novamente.");
  }
  return new PersistenciaError("Não foi possível salvar o documento. Tente novamente.");
}

export class SupabaseDocumentoDaFichaRepository implements DocumentoDaFichaRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async listar(fichaId: string): Promise<Result<DocumentoDaFichaDto[], AppError>> {
    const { data, error } = await this.supabase
      .from("ficha_documentos")
      .select(COLUNAS_DO_DOCUMENTO_DA_FICHA)
      .eq("ficha_id", fichaId)
      .order("enviado_em", { ascending: true });
    if (error) return err(new ConsultaError(`Erro ao listar os documentos: ${error.message}`));
    const lidos = z.array(documentoDaFichaRowSchema).safeParse(data);
    if (!lidos.success) {
      return err(new ConsultaError("Os documentos da Ficha vieram num formato inesperado."));
    }
    return ok(
      lidos.data.map((linha) => ({
        id: linha.id,
        categoria: linha.categoria,
        socioRef: linha.socio_ref,
        rotulo: linha.rotulo,
        versao: linha.versao,
        nomeDoArquivo: linha.nome_do_arquivo,
        tipoMime: linha.tipo_mime,
        tamanhoEmBytes: linha.tamanho_em_bytes,
        enviadoEm: linha.enviado_em,
      })),
    );
  }

  async registrar(documento: NovoDocumentoDaFicha): Promise<Result<{ versao: number }, AppError>> {
    const { data, error } = await this.supabase.rpc("registrar_documento_da_ficha", {
      p_id: documento.id,
      p_ficha_id: documento.fichaId,
      p_categoria: documento.categoria,
      p_socio_ref: documento.socioRef,
      p_rotulo: documento.rotulo,
      p_caminho: documento.caminho,
      p_nome: documento.nomeDoArquivo,
      p_mime: documento.tipoMime,
      p_tamanho: documento.tamanhoEmBytes,
    });
    if (error) return err(erroDaEscrita(error));
    const versao = z.number().safeParse(data);
    return versao.success
      ? ok({ versao: versao.data })
      : err(new PersistenciaError("O banco não devolveu a versão do documento."));
  }

  async remover(documentoId: string): Promise<Result<{ caminho: string }, AppError>> {
    const { data, error } = await this.supabase.rpc("remover_documento_da_ficha", {
      p_id: documentoId,
    });
    if (error) return err(erroDaEscrita(error));
    const caminho = z.string().safeParse(data);
    return caminho.success
      ? ok({ caminho: caminho.data })
      : err(new PersistenciaError("O banco não devolveu o caminho do documento."));
  }
}
