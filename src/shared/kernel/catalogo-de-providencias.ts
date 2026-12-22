import type { CategoriaDeDocumento } from "@/shared/kernel/documentos-da-ficha";
import type { RegimeValor } from "@/shared/kernel/regimes";
import type { TipoDeFichaValor } from "@/shared/kernel/tipos-de-ficha";

export const ESTADOS_DA_PROVIDENCIA = [
  "a_fazer",
  "feito",
  "falta_assinar",
  "nao_se_aplica",
] as const;
export type EstadoDaProvidencia = (typeof ESTADOS_DA_PROVIDENCIA)[number];

export type TipoDeFichaDoCatalogo = TipoDeFichaValor;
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
  acessoAPortal: boolean;
  ordem: number;
};
