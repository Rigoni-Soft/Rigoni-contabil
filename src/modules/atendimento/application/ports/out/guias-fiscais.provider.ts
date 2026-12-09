import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";
import type { IdDeServico } from "@/shared/kernel/servicos-do-cliente";

export type TipoGuia = IdDeServico;

export type GuiaFiscal = {
  nomeArquivo: string;
  pdfBase64: string;
  competencia?: string;
  vencimento?: string;
  parcela?: string;
  valorCentavos?: number;
};

export interface GuiasFiscaisPort {
  buscar(clienteId: string, tipo: TipoGuia): Promise<Result<GuiaFiscal, AppError>>;
}
