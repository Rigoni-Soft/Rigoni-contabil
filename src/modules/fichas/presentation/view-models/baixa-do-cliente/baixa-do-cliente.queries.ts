import { useMutation } from "@tanstack/react-query";

import {
  criarFichaDeAlteracaoAction,
  criarFichaDeBaixaAction,
  salvarPassoDaFichaAction,
} from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";

export function useCriarFichaDeBaixaMutation() {
  return useMutation({
    mutationFn: (clienteId: string) => criarFichaDeBaixaAction({ clienteId }),
  });
}

export function useSalvarPassoDaBaixaMutation() {
  return useMutation({
    mutationFn: (entrada: { fichaId: string; dados: Record<string, string> }) =>
      salvarPassoDaFichaAction({ fichaId: entrada.fichaId, passo: "baixa", dados: entrada.dados }),
  });
}

export function useCriarFichaDeReativacaoMutation() {
  return useMutation({
    mutationFn: (clienteId: string) => criarFichaDeAlteracaoAction({ clienteId, reativar: true }),
  });
}
