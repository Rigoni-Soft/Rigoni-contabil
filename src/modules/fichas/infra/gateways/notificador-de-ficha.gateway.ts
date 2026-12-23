import type { SupabaseClient } from "@supabase/supabase-js";

import type { NotificadorPort } from "@/modules/fichas/application/ports/out/notificador.provider";
import type { AppError } from "@/shared/errors/app.error";
import { PersistenciaError } from "@/shared/errors/persistencia.error";
import { err, ok, type Result } from "@/shared/kernel/result";

export class NotificadorDeFichaGateway implements NotificadorPort {
  constructor(private readonly supabase: SupabaseClient) {}

  async notificar(fichaId: string): Promise<Result<void, AppError>> {
    const { error } = await this.supabase.rpc("notificar_ficha", { p_ficha_id: fichaId });
    if (error) {
      return err(new PersistenciaError(`Falha ao notificar sobre o formulário: ${error.message}`));
    }
    return ok(undefined);
  }
}
