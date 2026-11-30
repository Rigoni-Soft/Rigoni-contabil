import type { SetorOferecido } from "@/modules/atendimento/domain/value-objects/setor-oferecido.vo";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface SetoresProvider {
  /** Setores ativos em ordem alfabética pt-BR, com a marca da recepção. */
  ativos(): Promise<Result<SetorOferecido[], AppError>>;
  /** Slug → nome de todos os Setores, inclusive inativos (histórico). */
  rotulos(): Promise<Result<Record<string, string>, AppError>>;
}
