export type SetorSlug = string;
export const SLUG_DE_SETOR = /^[a-z][a-z0-9_]*$/;

export const SETOR_ADM = "administrativo";
export const SETOR_RH = "rh";
export const SETOR_SN = "simples_nacional";
export const SETOR_SOCIETARIO = "societario";
export const SETOR_TRIBUTARIO = "tributario";
export const ROTA_ADM = "/administrativo";
export const ROTA_ADM_SETORES = `${ROTA_ADM}/setores`;
export const ROTA_ADM_FUNCIONARIOS = `${ROTA_ADM}/funcionarios`;
export const ROTA_SN = "/simples-nacional";
export const ROTA_SOCIETARIO = "/societario";
export const ROTA_SOCIETARIO_PROVIDENCIAS = `${ROTA_SOCIETARIO}/providencias`;
export const ROTA_RH = "/rh";
export const ROTA_RH_FUNCIONARIOS = `${ROTA_RH}/funcionarios`;
export const ROTA_RH_SERVICOS = `${ROTA_RH}/servicos`;
export const ROTA_RH_FOLHA_DE_PONTO = `${ROTA_RH}/folha-de-ponto`;
export const ROTA_POR_SETOR: Record<string, string> = {
  [SETOR_ADM]: ROTA_ADM,
  [SETOR_SN]: ROTA_SN,
  [SETOR_RH]: ROTA_RH,
  [SETOR_SOCIETARIO]: ROTA_SOCIETARIO,
};

export const rotaDoSetor = (slug: string): string | undefined =>
  Object.hasOwn(ROTA_POR_SETOR, slug) ? ROTA_POR_SETOR[slug] : undefined;

export const ehSetor = (valor: string): boolean => SLUG_DE_SETOR.test(valor);

export const rotuloDoSetor = (rotulos: Record<string, string>, slug: string): string =>
  Object.hasOwn(rotulos, slug) ? rotulos[slug] : slug;
