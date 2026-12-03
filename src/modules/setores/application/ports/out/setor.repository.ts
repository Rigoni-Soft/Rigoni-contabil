import type { Setor } from "@/modules/setores/domain/entities/setor.entity";
import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface SetorRepository {
  listarTodos(): Promise<Result<Setor[], AppError>>;
}

export type SetorComPessoas = Setor & { lider: string | null; pessoasAtivas: number };

export interface SetoresDoAdmRepository {
  listarComPessoas(): Promise<Result<SetorComPessoas[], AppError>>;
}
