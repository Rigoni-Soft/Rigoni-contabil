import { useMutation } from "@tanstack/react-query";

import { criarFichaDeAlteracaoAction } from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";

export function useCriarFichaDeAlteracaoMutation() {
  return useMutation({
    mutationFn: (clienteId: string) => criarFichaDeAlteracaoAction({ clienteId }),
  });
}
