import type { SupabaseClient } from "@supabase/supabase-js";

import type { NovoDocumentoDaFicha } from "@/modules/fichas/application/ports/out/documento-da-ficha.repository";
import type {
  FichaPeloTokenDto,
  ProspectRepository,
} from "@/modules/fichas/application/ports/out/prospect.repository";
import { INDISPONIVEL } from "@/modules/fichas/application/services/escrita-pelo-link.service";
import { fichaPeloTokenSchema } from "@/modules/fichas/infra/dtos/prospect-row.dto";
import {
  erroDoBanco,
  PG_CONFLITO_DE_ESCRITA,
  PG_ESTADO_INVALIDO,
  PG_LIMITE_EXCEDIDO,
  PG_NAO_ENCONTRADO,
  PG_PARAMETRO_INVALIDO,
  PG_SEM_PERMISSAO,
  PG_VIOLACAO_DE_CHECK,
} from "@/modules/fichas/infra/mappers/erro-do-banco.mapper";
import type { AppError } from "@/shared/errors/app.error";
import { ConflictError } from "@/shared/errors/conflict.error";
import { ConsultaError } from "@/shared/errors/consulta.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { ValidationError } from "@/shared/errors/validation.error";
import { DOCUMENTOS_DA_FICHA_TAMANHO_RECUSADO } from "@/shared/kernel/documentos-da-ficha";
import { err, ok, type Result } from "@/shared/kernel/result";

function erroDaEscrita(error: { code?: string }): AppError {
  return erroDoBanco(
    error.code,
    {
      [PG_NAO_ENCONTRADO]: new NotFoundError(INDISPONIVEL),
      [PG_ESTADO_INVALIDO]: new ConflictError("O formulário já foi recebido."),
      [PG_SEM_PERMISSAO]: new ForbiddenError("Isso não se preenche por aqui."),
      [PG_VIOLACAO_DE_CHECK]: new ValidationError(
        "Informe o seu nome, o nome da empresa e a data.",
      ),
      [PG_PARAMETRO_INVALIDO]: new ValidationError("Os dados enviados são grandes demais."),
      [PG_CONFLITO_DE_ESCRITA]: new ConflictError("As atividades mudaram. Tente de novo."),
      [PG_LIMITE_EXCEDIDO]: new ValidationError(DOCUMENTOS_DA_FICHA_TAMANHO_RECUSADO),
    },
    "Não foi possível salvar. Tente novamente.",
  );
}

export class SupabaseProspectRepository implements ProspectRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async abrir(tokenHash: string): Promise<Result<FichaPeloTokenDto | null, AppError>> {
    const { data, error } = await this.supabase.rpc("prospect_abrir", { p_hash: tokenHash });
    if (error) return err(new ConsultaError("Não foi possível abrir o link."));
    if (data === null) return ok(null);
    const lida = fichaPeloTokenSchema.safeParse(data);
    return lida.success ? ok(lida.data) : err(new ConsultaError("Não foi possível abrir o link."));
  }

  async consumir(
    tokenHash: string,
    tipo: "escrita" | "upload",
    maximo: number,
  ): Promise<Result<boolean, AppError>> {
    const { data, error } = await this.supabase.rpc("prospect_consumir", {
      p_hash: tokenHash,
      p_tipo: tipo,
      p_maximo: maximo,
    });
    return error ? err(erroDaEscrita(error)) : ok(data === true);
  }

  async aceitar(tokenHash: string, versaoDoTexto: string): Promise<Result<void, AppError>> {
    return this.escrever("prospect_aceitar", { p_hash: tokenHash, p_versao: versaoDoTexto });
  }

  async identificar(
    tokenHash: string,
    nome: string,
    contato: string,
  ): Promise<Result<void, AppError>> {
    return this.escrever("prospect_identificar", {
      p_hash: tokenHash,
      p_nome: nome,
      p_contato: contato,
    });
  }

  async salvarPasso(
    tokenHash: string,
    passo: string,
    dados: Record<string, unknown>,
    atividadesLidas?: unknown[],
  ): Promise<Result<void, AppError>> {
    return this.escrever("prospect_salvar_passo", {
      p_hash: tokenHash,
      p_passo: passo,
      p_dados: dados,
      ...(atividadesLidas && { p_esperado: atividadesLidas }),
    });
  }

  async registrarDocumento(
    tokenHash: string,
    documento: Omit<NovoDocumentoDaFicha, "fichaId">,
  ): Promise<Result<{ versao: number }, AppError>> {
    const { data, error } = await this.supabase.rpc("prospect_registrar_documento", {
      p_hash: tokenHash,
      p_id: documento.id,
      p_categoria: documento.categoria,
      p_socio_ref: documento.socioRef,
      p_rotulo: documento.rotulo,
      p_caminho: documento.caminho,
      p_nome: documento.nomeDoArquivo,
      p_mime: documento.tipoMime,
      p_tamanho: documento.tamanhoEmBytes,
    });
    return error ? err(erroDaEscrita(error)) : ok({ versao: Number(data) });
  }

  async enviar(tokenHash: string): Promise<Result<void, AppError>> {
    return this.escrever("prospect_enviar", { p_hash: tokenHash });
  }

  async cancelarAbandonadas(): Promise<Result<number, AppError>> {
    const { data, error } = await this.supabase.rpc("cancelar_fichas_com_link_abandonado");
    return error ? err(erroDaEscrita(error)) : ok(Number(data));
  }

  private async escrever(
    funcao: string,
    argumentos: Record<string, unknown>,
  ): Promise<Result<void, AppError>> {
    const { error } = await this.supabase.rpc(funcao, argumentos);
    return error ? err(erroDaEscrita(error)) : ok(undefined);
  }
}
