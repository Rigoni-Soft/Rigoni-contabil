import { useQuery } from "@tanstack/react-query";

import type { AtoresEncontradosDto } from "@/modules/auditoria/application/dtos/ator-encontrado.dto";
import type { RegistroDoFeedDto } from "@/modules/auditoria/application/dtos/registro-acao.dto";
import {
  buscarAtoresAction,
  listarRegistrosAction,
} from "@/modules/auditoria/presentation/view-models/feed/feed.actions";
import type { FiltroFeedValues } from "@/modules/auditoria/presentation/view-models/feed/feed.schema";
import { contarCaracteres, TAMANHO_MINIMO_DO_TERMO_DE_BUSCA } from "@/shared/kernel/texto";

const feedAuditoriaKeys = {
  lista: (filtro: FiltroFeedValues) => ["auditoria", "feed", filtro] as const,
  atores: (termo: string) => ["auditoria", "atores", termo] as const,
};

export function useBuscarAtores(termo: string) {
  return useQuery<AtoresEncontradosDto>({
    queryKey: feedAuditoriaKeys.atores(termo),
    queryFn: async () => {
      const resultado = await buscarAtoresAction({ termo });
      if (!resultado.ok) throw new Error(resultado.error.message);
      return resultado.data;
    },
    enabled: contarCaracteres(termo) >= TAMANHO_MINIMO_DO_TERMO_DE_BUSCA,
    staleTime: 30_000,
  });
}

export function useFeedAuditoria(filtro: FiltroFeedValues, initialData: RegistroDoFeedDto[]) {
  const semFiltro = Object.keys(filtro).length === 0;

  return useQuery({
    queryKey: feedAuditoriaKeys.lista(filtro),
    queryFn: async () => {
      const resultado = await listarRegistrosAction(filtro);
      if (!resultado.ok) throw new Error(resultado.error.message);
      return resultado.data;
    },
    initialData: semFiltro ? initialData : undefined,
    staleTime: 30_000,
  });
}
