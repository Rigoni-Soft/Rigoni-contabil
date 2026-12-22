export const TIPOS_DE_FICHA = ["abertura", "alteracao", "baixa", "transferencia"] as const;
export type TipoDeFichaValor = (typeof TIPOS_DE_FICHA)[number];

export const TIPOS_COM_LINK_DO_PROSPECT: readonly TipoDeFichaValor[] = [
  "abertura",
  "transferencia",
];
export const TIPOS_COM_CNPJ_NO_FORMULARIO: readonly TipoDeFichaValor[] = [
  "alteracao",
  "baixa",
  "transferencia",
];
export const TIPOS_QUE_SE_PROVIDENCIAM: readonly TipoDeFichaValor[] = [
  "abertura",
  "alteracao",
  "transferencia",
];

export const seProvidencia = (tipo: string | null): boolean =>
  TIPOS_QUE_SE_PROVIDENCIAM.some((providenciavel) => providenciavel === tipo);
