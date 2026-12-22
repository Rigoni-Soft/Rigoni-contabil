export const TIPOS_DE_FICHA = ["abertura", "alteracao", "baixa", "transferencia"] as const;
export type TipoDeFichaValor = (typeof TIPOS_DE_FICHA)[number];
