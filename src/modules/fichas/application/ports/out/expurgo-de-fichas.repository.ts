import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type FichaParaExpurgoDto = { fichaId: string; caminhos: string[] };

export interface ExpurgoDeFichasRepository {
  listarCanceladasParaExpurgo(limite: number): Promise<Result<FichaParaExpurgoDto[], AppError>>;
  expurgar(fichaId: string): Promise<Result<boolean, AppError>>;
}
