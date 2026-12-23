import type { SupabaseClient } from "@supabase/supabase-js";

import type {
  AvisosDasFichasRepository,
  PrazoEmAbertoDto,
} from "@/modules/fichas/application/ports/out/avisos-das-fichas.repository";
import type { MarcoDoPrazo } from "@/modules/fichas/domain/services/providencias-da-ficha.service";
import {
  linksExpiradosRowSchema,
  prazosEmAbertoRowSchema,
} from "@/modules/fichas/infra/dtos/avisos-das-fichas-row.dto";
import type { AppError } from "@/shared/errors/app.error";
import { ConsultaError } from "@/shared/errors/consulta.error";
import { PersistenciaError } from "@/shared/errors/persistencia.error";
import { err, ok, type Result } from "@/shared/kernel/result";

export class SupabaseAvisosDasFichasRepository implements AvisosDasFichasRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async listarLinksExpiradosSemAviso(agora: Date): Promise<Result<string[], AppError>> {
    const { data, error } = await this.supabase
      .from("ficha_links")
      .select("id, fichas!inner(estado)")
      .is("revogado_em", null)
      .is("aviso_de_expiracao_em", null)
      .lte("expira_em", agora.toISOString())
      .eq("fichas.estado", "rascunho");
    const lidas = linksExpiradosRowSchema.safeParse(data);
    if (error || !lidas.success) {
      return err(new ConsultaError("Erro ao listar os links expirados."));
    }
    return ok(lidas.data.map((linha) => linha.id));
  }

  async listarPrazosEmAberto(): Promise<Result<PrazoEmAbertoDto[], AppError>> {
    const { data, error } = await this.supabase
      .rpc("providencias_em_aberto_base")
      .not("prazo", "is", null);
    const lidas = prazosEmAbertoRowSchema.safeParse(data);
    if (error || !lidas.success) {
      return err(new ConsultaError("Erro ao listar os prazos das providências."));
    }
    return ok(
      lidas.data.map(({ ficha_id, chave, prazo }) => ({ fichaId: ficha_id, chave, prazo })),
    );
  }

  avisarLinkExpirado(linkId: string): Promise<Result<boolean, AppError>> {
    return this.avisar("avisar_link_expirado", { p_link_id: linkId });
  }

  avisarPrazo(
    fichaId: string,
    chave: string,
    marco: MarcoDoPrazo,
  ): Promise<Result<boolean, AppError>> {
    return this.avisar("avisar_prazo_da_providencia", {
      p_ficha_id: fichaId,
      p_chave: chave,
      p_marco: marco,
    });
  }

  private async avisar(
    funcao: string,
    parametros: Record<string, string>,
  ): Promise<Result<boolean, AppError>> {
    const { data, error } = await this.supabase.rpc(funcao, parametros);
    if (error) return err(new PersistenciaError(`Não foi possível avisar: ${error.message}`));
    return ok(data === true);
  }
}
