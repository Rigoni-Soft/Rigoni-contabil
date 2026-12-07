import { AppError } from "@/shared/errors/app.error";

export const CODIGOS_DE_RECUSA_FISCAL = [
  "ja_pago",
  "sem_debito",
  "abaixo_do_minimo",
  "declaracao_nao_transmitida",
  "limite_de_parcelas",
] as const;

export type CodigoDeRecusaFiscal = (typeof CODIGOS_DE_RECUSA_FISCAL)[number];

export class RecusaFiscalError extends AppError {
  readonly code = "RECUSA_FISCAL";

  constructor(readonly recusa: CodigoDeRecusaFiscal) {
    super("O provedor fiscal não emite esta guia.");
  }
}
