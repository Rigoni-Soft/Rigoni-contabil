import { useMutation } from "@tanstack/react-query";

import {
  marcarProvidenciaDaFichaAction,
  marcarProvidenciaDoClienteAction,
} from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";

export type AlvoDasProvidencias = { fichaId: string } | { clienteId: string };

type Marca = {
  chave: string;
  estado: string;
  data: string | null;
  observacao: string | null;
  valor: string | null;
  setorDoAcesso: string | null;
};

export function useMarcarProvidenciaMutation() {
  return useMutation({
    mutationFn: ({ alvo, marca }: { alvo: AlvoDasProvidencias; marca: Marca }) =>
      "fichaId" in alvo
        ? marcarProvidenciaDaFichaAction({ ...marca, fichaId: alvo.fichaId })
        : marcarProvidenciaDoClienteAction({ ...marca, clienteId: alvo.clienteId }),
  });
}
