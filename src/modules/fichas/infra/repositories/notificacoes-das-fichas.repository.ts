import type { SupabaseClient } from "@supabase/supabase-js";

import type {
  NotificacoesDasFichasRepository,
  PrazoEmAbertoDto,
} from "@/modules/fichas/application/ports/out/notificacoes-das-fichas.repository";
import type { MarcoDoPrazo } from "@/modules/fichas/domain/services/providencias-da-ficha.service";
import {
  eventosPendentesRowSchema,
  linksExpiradosRowSchema,
  prazosEmAbertoRowSchema,
} from "@/modules/fichas/infra/dtos/notificacoes-das-fichas-row.dto";
import type { AppError } from "@/shared/errors/app.error";
import { ConsultaError } from "@/shared/errors/consulta.error";
import { PersistenciaError } from "@/shared/errors/persistencia.error";
import { err, ok, type Result } from "@/shared/kernel/result";

const TAMANHO_DA_PAGINA = 1000;

export class SupabaseNotificacoesDasFichasRepository implements NotificacoesDasFichasRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async listarFichasComEventoPendente(): Promise<Result<string[], AppError>> {
    const { data, error } = await this.supabase
      .from("ficha_linha_do_tempo")
      .select("ficha_id")
      .is("notificada_em", null);
    const lidas = eventosPendentesRowSchema.safeParse(data);
    if (error || !lidas.success) {
      return err(new ConsultaError("Erro ao listar as notificações pendentes."));
    }
    return ok([...new Set(lidas.data.map((linha) => linha.ficha_id))]);
  }

  notificarPendentes(fichaId: string): Promise<Result<boolean, AppError>> {
    return this.notificar("notificar_pendentes_da_ficha", { p_ficha_id: fichaId });
  }

  async listarLinksExpiradosSemNotificacao(agora: Date): Promise<Result<string[], AppError>> {
    const { data, error } = await this.supabase
      .from("ficha_links")
      .select("id, fichas!inner(estado)")
      .is("revogado_em", null)
      .is("expiracao_notificada_em", null)
      .lte("expira_em", agora.toISOString())
      .eq("fichas.estado", "rascunho");
    const lidas = linksExpiradosRowSchema.safeParse(data);
    if (error || !lidas.success) {
      return err(new ConsultaError("Erro ao listar os links expirados."));
    }
    return ok(lidas.data.map((linha) => linha.id));
  }

  async listarPrazosEmAberto(): Promise<Result<PrazoEmAbertoDto[], AppError>> {
    const prazos: PrazoEmAbertoDto[] = [];
    for (;;) {
      const de = prazos.length;
      const { data, error } = await this.supabase
        .rpc("providencias_em_aberto_base")
        .not("prazo", "is", null)
        .order("ficha_id")
        .order("chave")
        .range(de, de + TAMANHO_DA_PAGINA - 1);
      const lidas = prazosEmAbertoRowSchema.safeParse(data);
      if (error || !lidas.success) {
        return err(new ConsultaError("Erro ao listar os prazos das providências."));
      }
      if (lidas.data.length === 0) return ok(prazos);
      prazos.push(
        ...lidas.data.map(({ ficha_id, chave, prazo }) => ({ fichaId: ficha_id, chave, prazo })),
      );
    }
  }

  notificarLinkExpirado(linkId: string): Promise<Result<boolean, AppError>> {
    return this.notificar("notificar_link_expirado", { p_link_id: linkId });
  }

  notificarPrazo(
    fichaId: string,
    chave: string,
    marco: MarcoDoPrazo,
  ): Promise<Result<boolean, AppError>> {
    return this.notificar("notificar_prazo_da_providencia", {
      p_ficha_id: fichaId,
      p_chave: chave,
      p_marco: marco,
    });
  }

  private async notificar(
    funcao: string,
    parametros: Record<string, string>,
  ): Promise<Result<boolean, AppError>> {
    const { data, error } = await this.supabase.rpc(funcao, parametros);
    if (error) return err(new PersistenciaError(`Não foi possível notificar: ${error.message}`));
    return ok(data === true);
  }
}
