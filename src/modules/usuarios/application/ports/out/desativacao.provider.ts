import type { UsuarioId } from "@/modules/usuarios/domain/entities/usuario.entity";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type TrabalhoDaPessoa = { clientesSoltos: number; atendimentosDevolvidos: number };

export interface DesativacaoPort {
  contarTrabalho(alvoId: UsuarioId): Promise<Result<TrabalhoDaPessoa, AppError>>;
  desativar(alvoId: UsuarioId, atorId: UsuarioId): Promise<Result<void, AppError>>;
  registrarBloqueio(alvoId: UsuarioId): Promise<Result<void, AppError>>;
}
