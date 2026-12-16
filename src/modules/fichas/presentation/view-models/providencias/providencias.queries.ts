import { useMutation } from "@tanstack/react-query";

import type { MarcaDaProvidenciaInput } from "@/modules/fichas/application/ports/in/marcar-providencia.provider";
import {
  marcarProvidenciaDaFichaAction,
  marcarProvidenciaDoClienteAction,
} from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";

export type AlvoDasProvidencias = { fichaId: string } | { clienteId: string };

export function useMarcarProvidenciaMutation() {
  return useMutation({
    mutationFn: ({ alvo, marca }: { alvo: AlvoDasProvidencias; marca: MarcaDaProvidenciaInput }) =>
      "fichaId" in alvo
        ? marcarProvidenciaDaFichaAction({ ...marca, fichaId: alvo.fichaId })
        : marcarProvidenciaDoClienteAction({ ...marca, clienteId: alvo.clienteId }),
  });
}
