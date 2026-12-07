import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";

export type DocumentoPdfDto = { nomeArquivo: string; pdfBase64: string };

export type GuiaDasDto = DocumentoPdfDto & {
  competencia: string;
  valorCentavos: number;
  multaCentavos?: number;
  jurosCentavos?: number;
  vencimento: string;
};

export type GuiaParcelamentoDto = DocumentoPdfDto & {
  parcela: string;
  valorCentavos?: number;
  vencimento?: string;
};

export type AutorizacaoDto = { vigente: true; dataExpiracao: string } | { vigente: false };

export type RegimeDoSimples = "simples_nacional" | "mei";

export type PedidoDas = {
  regime: RegimeDoSimples;
  periodo: string;
  consolidacao?: string;
};

export type PedidoGuiasParcelamento = {
  regime: RegimeDoSimples;
  ignorar: readonly string[];
};

export interface ObrigacoesFiscaisPort {
  buscarDas(cnpj: string, pedido?: PedidoDas): Promise<Result<GuiaDasDto, AppError>>;
  buscarGuiasParcelamento(
    cnpj: string,
    pedido: PedidoGuiasParcelamento,
  ): Promise<Result<GuiaParcelamentoDto[], AppError>>;
  consultarAutorizacao(cnpj: string): Promise<Result<AutorizacaoDto, AppError>>;
}
