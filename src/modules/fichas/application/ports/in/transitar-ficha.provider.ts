import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

type TransicaoDaFicha =
  | { acao: "confirmar" }
  | { acao: "verificar" }
  | { acao: "devolver"; motivo: string }
  | { acao: "delegar"; liderId: string }
  | { acao: "revogar_delegacao" };

export type TransitarFichaInput = { fichaId: string } & TransicaoDaFicha;

export interface TransitarFichaPort {
  execute(input: TransitarFichaInput): Promise<Result<void, AppError>>;
}
