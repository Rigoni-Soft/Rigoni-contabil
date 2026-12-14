import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type LinkGravadoDto = {
  geradoPorNome: string;
  geradoEm: string;
  expiraEm: string;
  revogadoEm: string | null;
  tokenHash: string;
  semente: string | null;
};

export interface LinkDaFichaRepository {
  buscar(fichaId: string): Promise<Result<LinkGravadoDto | null, AppError>>;
  gerar(fichaId: string, tokenHash: string, semente: string): Promise<Result<void, AppError>>;
  revogar(fichaId: string): Promise<Result<void, AppError>>;
  reabrir(fichaId: string): Promise<Result<void, AppError>>;
}
