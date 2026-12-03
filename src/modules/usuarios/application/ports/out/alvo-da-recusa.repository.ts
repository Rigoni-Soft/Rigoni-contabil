import type { Usuario, UsuarioId } from "@/modules/usuarios/domain/entities/usuario.entity";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

// Identifica o alvo de uma recusa mesmo quando o ator não o enxerga (ADR 0015).
export interface AlvoDaRecusaRepository {
  buscarPorId(id: UsuarioId): Promise<Result<Usuario | null, AppError>>;
}
