import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import type {
  CursorDeNotificacao,
  NotificacaoCrua,
} from "@/modules/notificacoes/application/dtos/notificacao.dto";
import type { NotificacaoRepository } from "@/modules/notificacoes/application/ports/out/notificacao.repository";
import { TIPOS_DE_NOTIFICACAO } from "@/modules/notificacoes/domain/value-objects/tipo-de-notificacao.vo";
import type { AppError } from "@/shared/errors/app.error";
import { ConsultaError } from "@/shared/errors/consulta.error";
import { PersistenciaError } from "@/shared/errors/persistencia.error";
import { err, ok, type Result } from "@/shared/kernel/result";

const rowSchema = z.array(
  z.object({
    id: z.string(),
    tipo: z.enum(TIPOS_DE_NOTIFICACAO),
    cliente_id: z.string().nullable(),
    ficha_id: z.string().nullable(),
    alteracao_id: z.string().nullable(),
    alteracao_numero: z.number().int().nullable(),
    mensagem: z.string().nullable(),
    regime: z.string().nullable(),
    setor: z.string().nullable(),
    dados: z.record(z.string(), z.string()).nullable(),
    criado_em: z.string(),
    visto_em: z.string().nullable(),
  }),
);

export class SupabaseNotificacoesGateway implements NotificacaoRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async listar(
    cursor: CursorDeNotificacao | null,
    limite: number,
  ): Promise<Result<NotificacaoCrua[], AppError>> {
    const { data, error } = await this.supabase.rpc("listar_notificacoes", {
      p_limite: limite,
      p_cursor_visto: cursor?.visto ?? null,
      p_cursor_criado_em: cursor?.criadoEm ?? null,
      p_cursor_id: cursor?.id ?? null,
    });
    if (error) return err(new ConsultaError("Falha ao listar as notificações."));
    const linhas = rowSchema.safeParse(data);
    if (!linhas.success) {
      return err(new ConsultaError("Resposta inesperada das notificações."));
    }
    return ok(
      linhas.data.map((l) => ({
        id: l.id,
        tipo: l.tipo,
        clienteId: l.cliente_id,
        fichaId: l.ficha_id,
        alteracaoId: l.alteracao_id,
        alteracaoNumero: l.alteracao_numero,
        mensagem: l.mensagem,
        regime: l.regime,
        setor: l.setor,
        dados: l.dados,
        criadoEm: l.criado_em,
        vistoEm: l.visto_em,
      })),
    );
  }

  async contarNaoVistas(): Promise<Result<number, AppError>> {
    const { count, error } = await this.supabase
      .from("notificacoes")
      .select("id", { count: "exact", head: true })
      .is("visto_em", null);
    if (error || count === null) {
      return err(new ConsultaError("Falha ao contar as notificações."));
    }
    return ok(count);
  }

  async marcarVista(notificacaoId: string): Promise<Result<void, AppError>> {
    const { error } = await this.supabase.rpc("marcar_notificacao_vista", {
      p_id: notificacaoId,
    });
    if (error) {
      return err(new PersistenciaError("Falha ao marcar a notificação como vista."));
    }
    return ok(undefined);
  }
}
