import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import type {
  LinkDaFichaRepository,
  LinkGravadoDto,
} from "@/modules/fichas/application/ports/out/link-da-ficha.repository";
import { linkDaFichaRowSchema } from "@/modules/fichas/infra/dtos/ficha-row.dto";
import {
  erroDoBanco,
  PG_ESTADO_INVALIDO,
  PG_NAO_ENCONTRADO,
  PG_SEM_PERMISSAO,
} from "@/modules/fichas/infra/mappers/erro-do-banco.mapper";
import type { AppError } from "@/shared/errors/app.error";
import { ConflictError } from "@/shared/errors/conflict.error";
import { ConsultaError } from "@/shared/errors/consulta.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { err, ok, type Result } from "@/shared/kernel/result";

function erroDaEscrita(error: { code?: string }): AppError {
  return erroDoBanco(
    error.code,
    {
      [PG_SEM_PERMISSAO]: new ForbiddenError("Você não cuida deste link."),
      [PG_NAO_ENCONTRADO]: new NotFoundError("Formulário não encontrado."),
      [PG_ESTADO_INVALIDO]: new ConflictError(
        "O estado do formulário ou do link não permite esta ação.",
      ),
    },
    "Não foi possível salvar o link. Tente novamente.",
  );
}

export class SupabaseLinkDaFichaRepository implements LinkDaFichaRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async buscar(fichaId: string): Promise<Result<LinkGravadoDto | null, AppError>> {
    const { data, error } = await this.supabase.rpc("link_da_ficha", { p_ficha_id: fichaId });
    if (error) return err(new ConsultaError(`Erro ao ler o link: ${error.message}`));
    const lidos = z.array(linkDaFichaRowSchema).safeParse(data);
    if (!lidos.success) return err(new ConsultaError("O link veio num formato inesperado."));
    const [linha] = lidos.data;
    if (!linha) return ok(null);
    return ok({
      geradoPorNome: linha.gerado_por_nome ?? "",
      geradoEm: linha.gerado_em,
      expiraEm: linha.expira_em,
      revogadoEm: linha.revogado_em,
      tokenHash: linha.token_hash,
      semente: linha.semente,
    });
  }

  async gerar(
    fichaId: string,
    tokenHash: string,
    semente: string,
  ): Promise<Result<void, AppError>> {
    return this.escrever("gerar_link_da_ficha", {
      p_ficha_id: fichaId,
      p_token_hash: tokenHash,
      p_semente: semente,
    });
  }

  async revogar(fichaId: string): Promise<Result<void, AppError>> {
    return this.escrever("revogar_link_da_ficha", { p_ficha_id: fichaId });
  }

  async reabrir(fichaId: string): Promise<Result<void, AppError>> {
    return this.escrever("reabrir_link_da_ficha", { p_ficha_id: fichaId });
  }

  private async escrever(
    funcao: string,
    argumentos: Record<string, string>,
  ): Promise<Result<void, AppError>> {
    const { error } = await this.supabase.rpc(funcao, argumentos);
    return error ? err(erroDaEscrita(error)) : ok(undefined);
  }
}
