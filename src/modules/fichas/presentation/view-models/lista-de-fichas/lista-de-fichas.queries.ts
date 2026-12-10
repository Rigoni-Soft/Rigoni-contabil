export type FiltroDeFichas = { tipo?: string; estado?: string };

export const fichasKeys = {
  todas: ["fichas", "lista"] as const,
  lista: (filtro: FiltroDeFichas) => [...fichasKeys.todas, filtro] as const,
  busca: (termo: string) => ["fichas", "busca", termo] as const,
};
