import { useInfiniteQuery, useQuery } from "@tanstack/react-query";

import type { CursorDeNotificacao } from "@/modules/notificacoes/application/dtos/notificacao.dto";
import {
  contarNotificacoesNaoVistasAction,
  listarNotificacoesAction,
} from "@/modules/notificacoes/presentation/view-models/sino/notificacoes.actions";

export const notificacoesKeys = {
  todos: (usuarioId: string) => ["notificacoes", "sino", usuarioId] as const,
};

const INTERVALO_DO_POLLING_EM_MS = 30_000;

export function useContadorDeNotificacoesQuery(usuarioId: string) {
  return useQuery({
    queryKey: [...notificacoesKeys.todos(usuarioId), "contador"],
    queryFn: async () => {
      const resultado = await contarNotificacoesNaoVistasAction();
      if (!resultado.ok) throw new Error(resultado.error.message);
      return resultado.data;
    },
    refetchInterval: INTERVALO_DO_POLLING_EM_MS,
    staleTime: INTERVALO_DO_POLLING_EM_MS,
    retry: false,
  });
}

export function useListaDeNotificacoesQuery(usuarioId: string, habilitado: boolean) {
  return useInfiniteQuery({
    queryKey: [...notificacoesKeys.todos(usuarioId), "lista"],
    queryFn: async ({ pageParam }) => {
      const resultado = await listarNotificacoesAction(pageParam);
      if (!resultado.ok) throw new Error(resultado.error.message);
      return resultado.data;
    },
    initialPageParam: null as CursorDeNotificacao | null,
    getNextPageParam: (ultima) => ultima.proximoCursor,
    enabled: habilitado,
    retry: false,
  });
}
