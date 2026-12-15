import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  abrirLinkDoProspectAction,
  anexarPeloLinkAction,
  buscarAtividadePeloLinkAction,
  preencherPeloLinkAction,
} from "./prospect.actions";
import { atividadeDoProspect } from "./prospect.presenter";

export const prospectKeys = {
  ficha: (token: string) => ["fichas", "prospect", "ficha", token] as const,
  atividades: (termo: string) => ["fichas", "prospect", "atividades", termo] as const,
};

export function useAtividadesDoProspectQuery(token: string, termo: string, ligada: boolean) {
  return useQuery({
    queryKey: prospectKeys.atividades(termo),
    queryFn: async () => {
      const resultado = await buscarAtividadePeloLinkAction({ token, termo });
      if (!resultado.ok) throw new Error(resultado.error.message);
      return resultado.data.map(atividadeDoProspect);
    },
    enabled: ligada,
    staleTime: 30_000,
  });
}

export function useRelerFichaDoProspect(token: string) {
  const clienteDeConsultas = useQueryClient();
  return () =>
    clienteDeConsultas.fetchQuery({
      queryKey: prospectKeys.ficha(token),
      queryFn: () => abrirLinkDoProspectAction({ token }),
      staleTime: 0,
    });
}

export function usePreencherPeloLinkMutation() {
  return useMutation({
    mutationFn: (entrada: Parameters<typeof preencherPeloLinkAction>[0]) =>
      preencherPeloLinkAction(entrada),
  });
}

export function useAnexarPeloLinkMutation() {
  return useMutation({
    mutationFn: (formulario: FormData) => anexarPeloLinkAction(formulario),
  });
}
