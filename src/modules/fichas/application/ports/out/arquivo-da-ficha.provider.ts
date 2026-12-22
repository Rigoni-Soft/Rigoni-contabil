import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export interface ArquivoDaFichaStorage {
  enviar(caminho: string, arquivo: File): Promise<Result<void, AppError>>;
  remover(caminhos: string[]): Promise<Result<void, AppError>>;
  removerTodosDaFicha(fichaId: string): Promise<Result<void, AppError>>;
  link(caminho: string, segundos: number): Promise<Result<string, AppError>>;
}
