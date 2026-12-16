import type { CategoriaDeDocumento } from "@/shared/kernel/documentos-da-ficha";
import type { RegimeValor } from "@/shared/kernel/regimes";

export const ESTADOS_DA_PROVIDENCIA = [
  "a_fazer",
  "feito",
  "falta_assinar",
  "nao_se_aplica",
] as const;
export type EstadoDaProvidencia = (typeof ESTADOS_DA_PROVIDENCIA)[number];

export type TipoDeFichaDoCatalogo = "abertura" | "alteracao" | "baixa" | "transferencia";
export type ValorDaProvidencia = "protocolo" | "codigo_no_sistema_contabil";

export type ModeloDeProvidencia = {
  chave: string;
  nome: string;
  tipos: readonly TipoDeFichaDoCatalogo[];
  regimes: readonly RegimeValor[] | null;
  obrigatoria: boolean;
  valor: ValorDaProvidencia | null;
  documento: CategoriaDeDocumento | null;
  prazoDias: number | null;
  prazoBase: "data_da_ficha" | null;
  acessoAPortal: boolean;
  ordem: number;
};
