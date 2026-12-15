import { useQuery } from "@tanstack/react-query";

import { obterConversaAction } from "@/modules/atendimento/presentation/view-models/conversa/conversa.actions";

import { atendimentoCentralKeys } from "./atendimento-central.queries";

export function useConversaAberta(atendimentoId: string | null) {
  return useQuery({
    queryKey: atendimentoCentralKeys.conversaAberta(atendimentoId),
    enabled: atendimentoId !== null,
    queryFn: async () => {
      const resultado = await obterConversaAction(atendimentoId);
      if (!resultado.ok) throw new Error(resultado.error.message);
      return resultado.data;
    },
    gcTime: 0,
    staleTime: Infinity,
    retry: false,
  });
}
