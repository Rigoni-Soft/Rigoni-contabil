import type { AtorEncontradoDto } from "@/modules/auditoria/application/dtos/ator-encontrado.dto";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

/** Fonte de pessoas da busca: inclui usuários desativados, porque a auditoria os preserva. */
export interface BuscaDeAtoresPort {
  buscar(termo: string): Promise<Result<AtorEncontradoDto[], AppError>>;
}
