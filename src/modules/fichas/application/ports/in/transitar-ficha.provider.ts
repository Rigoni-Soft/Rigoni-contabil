import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

type TransicaoDaFicha =
  | { acao: "confirmar" }
  | { acao: "verificar" }
  | { acao: "devolver"; motivo: string }
  | { acao: "delegar"; liderId: string }
  | { acao: "revogar_delegacao" }
  | { acao: "cancelar"; motivo: string }
  | { acao: "pedir_cancelamento"; justificativa: string }
  | { acao: "anuir_cancelamento" }
  | { acao: "negar_cancelamento"; motivo: string };

export type TransitarFichaInput = { fichaId: string } & TransicaoDaFicha;

export interface TransitarFichaPort {
  execute(input: TransitarFichaInput): Promise<Result<void, AppError>>;
}
