import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import type { DocumentoDoClienteDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type {
  DocumentoDoClienteRepository,
  NovoDocumentoDoCliente,
} from "@/modules/fichas/application/ports/out/documento-do-cliente.repository";
import {
  COLUNAS_DO_DOCUMENTO_DA_FICHA,
  documentoDaFichaDeRow,
  documentoDaFichaRowSchema,
} from "@/modules/fichas/infra/dtos/documento-da-ficha-row.dto";
import {
  erroDoBanco,
  PG_SEM_PERMISSAO,
  PG_VIOLACAO_DE_CHECK,
  PG_VIOLACAO_DE_UNICIDADE,
} from "@/modules/fichas/infra/mappers/erro-do-banco.mapper";
import type { AppError } from "@/shared/errors/app.error";
import { ConflictError } from "@/shared/errors/conflict.error";
import { ConsultaError } from "@/shared/errors/consulta.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { PersistenciaError } from "@/shared/errors/persistencia.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { err, ok, type Result } from "@/shared/kernel/result";

export class SupabaseDocumentoDoClienteRepository implements DocumentoDoClienteRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async listar(clienteId: string): Promise<Result<DocumentoDoClienteDto[], AppError>> {
    const { data, error } = await this.supabase
      .from("cliente_documentos")
      .select(COLUNAS_DO_DOCUMENTO_DA_FICHA)
      .eq("cliente_id", clienteId)
      .order("enviado_em", { ascending: true });
    if (error) return err(new ConsultaError("Não foi possível listar os documentos do Cliente."));
    const lidos = z.array(documentoDaFichaRowSchema).safeParse(data);
    if (!lidos.success) {
      return err(new ConsultaError("Os documentos do Cliente vieram num formato inesperado."));
    }
    return ok(lidos.data.map(documentoDaFichaDeRow));
  }

  async registrar(
    documento: NovoDocumentoDoCliente,
  ): Promise<Result<{ versao: number }, AppError>> {
    const { data, error } = await this.supabase.rpc("registrar_documento_do_cliente", {
      p_id: documento.id,
      p_cliente_id: documento.clienteId,
      p_categoria: documento.categoria,
      p_socio_ref: documento.socioRef,
      p_rotulo: documento.rotulo,
      p_caminho: documento.caminho,
      p_nome: documento.nomeDoArquivo,
      p_mime: documento.tipoMime,
      p_tamanho: documento.tamanhoEmBytes,
      p_numero: documento.numeroDaAlteracao ?? null,
      p_data: documento.dataDaAlteracao ?? null,
    });
    if (error) {
      return err(
        erroDoBanco(
          error.code,
          {
            [PG_SEM_PERMISSAO]: new ForbiddenError("Você não anexa este documento no Cliente."),
            [PG_VIOLACAO_DE_CHECK]: new ValidationError("Os dados do documento não são válidos."),
            [PG_VIOLACAO_DE_UNICIDADE]: new ConflictError(
              "Outro envio deste documento ou o número da alteração já existe. Tente novamente.",
            ),
          },
          "Não foi possível salvar o documento. Tente novamente.",
        ),
      );
    }
    const versao = z.number().safeParse(data);
    return versao.success
      ? ok({ versao: versao.data })
      : err(new PersistenciaError("O banco não devolveu a versão do documento."));
  }

  async proximoNumeroDeAlteracao(clienteId: string): Promise<Result<number, AppError>> {
    const { data, error } = await this.supabase.rpc("proximo_numero_de_alteracao_contratual", {
      p_cliente_id: clienteId,
    });
    const numero = z.number().int().safeParse(data);
    return error || !numero.success
      ? err(new ConsultaError("Não foi possível sugerir o número da alteração contratual."))
      : ok(numero.data);
  }

  async caminhoDe(documentoId: string): Promise<Result<string | null, AppError>> {
    const { data, error } = await this.supabase
      .from("cliente_documentos")
      .select("caminho")
      .eq("id", documentoId)
      .maybeSingle();
    if (error) return err(new ConsultaError("Não foi possível ler o documento do Cliente."));
    if (data === null) return ok(null);
    const linha = z.object({ caminho: z.string() }).safeParse(data);
    return linha.success
      ? ok(linha.data.caminho)
      : err(new ConsultaError("O documento do Cliente veio num formato inesperado."));
  }
}
