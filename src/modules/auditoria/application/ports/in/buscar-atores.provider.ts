import type { AtoresEncontradosDto } from "@/modules/auditoria/application/dtos/ator-encontrado.dto";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface BuscarAtoresPort {
  execute(termo: string): Promise<Result<AtoresEncontradosDto, AppError>>;
}
