import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type FichaParaExpurgoDto = { fichaId: string; caminhos: string[] };

export interface ExpurgoDeFichasRepository {
  /** Fichas canceladas há mais de 90 dias, com os caminhos dos arquivos delas. */
  listarCanceladasParaExpurgo(limite: number): Promise<Result<FichaParaExpurgoDto[], AppError>>;
  /** Apaga a Ficha (o banco confere o estado e o prazo de novo); falso quando não era mais candidata. */
  expurgar(fichaId: string): Promise<Result<boolean, AppError>>;
}
