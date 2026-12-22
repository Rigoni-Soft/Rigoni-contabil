import { useMutation } from "@tanstack/react-query";

import { criarFichaDeTransferenciaAction } from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";

export function useCriarFichaDeTransferenciaMutation() {
  return useMutation({
    mutationFn: (cnpj: string) => criarFichaDeTransferenciaAction({ cnpj }),
  });
}
