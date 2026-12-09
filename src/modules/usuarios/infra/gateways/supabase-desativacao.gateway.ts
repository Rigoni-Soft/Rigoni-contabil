import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import type {
  DesativacaoPort,
  TrabalhoDaPessoa,
} from "@/modules/usuarios/application/ports/out/desativacao.provider";
import type { UsuarioId } from "@/modules/usuarios/domain/entities/usuario.entity";
import type { AppError } from "@/shared/errors/app.error";
import { ForbiddenError } from "@/shared/errors/forbidden.error";
import { PersistenciaError } from "@/shared/errors/persistencia.error";
import { err, ok, type Result } from "@/shared/kernel/result";

const trabalhoRowSchema = z.object({
  clientes_soltos: z.number(),
  atendimentos_devolvidos: z.number(),
});

export class SupabaseDesativacaoGateway implements DesativacaoPort {
  constructor(private readonly supabaseAdmin: SupabaseClient) {}

  async desativar(alvoId: UsuarioId, atorId: UsuarioId): Promise<Result<void, AppError>> {
    const { error } = await this.supabaseAdmin.rpc("desativar_usuario", {
      alvo_id: alvoId,
      ator_id: atorId,
    });
    if (error?.code === "42501") return err(new ForbiddenError("Ação não permitida."));
    if (error) return err(new PersistenciaError(`Falha em desativar_usuario: ${error.message}`));
    return ok(undefined);
  }

  async contarTrabalho(alvoId: UsuarioId): Promise<Result<TrabalhoDaPessoa, AppError>> {
    const { data, error } = await this.supabaseAdmin
      .rpc("contar_trabalho_da_pessoa", { alvo_id: alvoId })
      .single();
    const linha = trabalhoRowSchema.safeParse(data);
    if (error || !linha.success) {
      const detalhe = error?.message ?? "formato inesperado";
      return err(new PersistenciaError(`Falha em contar_trabalho_da_pessoa: ${detalhe}`));
    }
    return ok({
      clientesSoltos: linha.data.clientes_soltos,
      atendimentosDevolvidos: linha.data.atendimentos_devolvidos,
    });
  }

  async registrarBloqueio(alvoId: UsuarioId): Promise<Result<void, AppError>> {
    const { error } = await this.supabaseAdmin
      .from("perfis")
      .update({ banido_em: new Date().toISOString() })
      .eq("id", alvoId)
      .is("banido_em", null);
    if (error) return err(new PersistenciaError(`Falha ao registrar bloqueio: ${error.message}`));
    return ok(undefined);
  }
}
