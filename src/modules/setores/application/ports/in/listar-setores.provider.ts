import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type SetorAtivoDto = { slug: string; nome: string; recepcao: boolean };

export type SetoresListadosDto = {
  /** Slug → nome de todos os Setores, inclusive inativos (histórico, auditoria). */
  rotulos: Record<string, string>;
  /** Setores ativos em ordem alfabética pt-BR (sem acento nem caixa), com a marca da recepção. */
  ativos: SetorAtivoDto[];
  /** Slug da recepção ativa; null só se o banco estiver sem recepção designada. */
  recepcao: string | null;
};

export interface ListarSetoresPort {
  execute(): Promise<Result<SetoresListadosDto, AppError>>;
}
