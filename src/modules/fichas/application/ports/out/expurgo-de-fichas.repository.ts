import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface ExpurgoDeFichasRepository {
  listarCanceladasParaExpurgo(limite: number): Promise<Result<string[], AppError>>;
  expurgar(fichaId: string): Promise<Result<boolean, AppError>>;
  listarComArquivosAApagar(limite: number): Promise<Result<string[], AppError>>;
  concluirArquivosApagados(fichaId: string): Promise<Result<void, AppError>>;
}
