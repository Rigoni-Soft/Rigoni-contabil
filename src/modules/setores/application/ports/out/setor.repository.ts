import type { Setor } from "@/modules/setores/domain/entities/setor.entity";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface SetorRepository {
  listarTodos(): Promise<Result<Setor[], AppError>>;
}
