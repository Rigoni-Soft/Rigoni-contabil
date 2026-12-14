import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { LinkDaFichaDto } from "@/modules/fichas/application/dtos/ficha.dto";
import {
  concluirFichaAction,
  gerirLinkAction,
  listarDelegaveisAction,
  obterLinkAction,
  transitarFichaAction,
} from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";

export const fichaKeys = {
  link: (fichaId: string | null) => ["fichas", "link", fichaId] as const,
  delegaveis: (fichaId: string | null) => ["fichas", "delegaveis", fichaId] as const,
  documentos: (fichaId: string | null) => ["fichas", "documentos", fichaId] as const,
  atividades: (termo: string) => ["fichas", "atividades", termo] as const,
};

export function useLinkDaFichaQuery(
  fichaId: string | null,
  ligada: boolean,
  inicial?: LinkDaFichaDto | null,
) {
  return useQuery({
    queryKey: fichaKeys.link(fichaId),
    queryFn: async () => {
      const resultado = await obterLinkAction({ fichaId });
      if (!resultado.ok) throw new Error(resultado.error.message);
      return resultado.data;
    },
    enabled: ligada && !!fichaId,
    initialData: inicial,
    staleTime: 30_000,
  });
}

export function useGerirLinkMutation() {
  const clienteDeConsultas = useQueryClient();
  return useMutation({
    mutationFn: (entrada: { fichaId: string; acao: "gerar" | "revogar" | "reabrir" }) =>
      gerirLinkAction(entrada),
    onSuccess: async (resultado, { fichaId }) => {
      if (!resultado.ok) return;
      await clienteDeConsultas.invalidateQueries({ queryKey: fichaKeys.link(fichaId) });
    },
  });
}

export function useDelegaveisQuery(fichaId: string | null, ligada: boolean) {
  return useQuery({
    queryKey: fichaKeys.delegaveis(fichaId),
    queryFn: async () => {
      const resultado = await listarDelegaveisAction({ fichaId });
      if (!resultado.ok) throw new Error(resultado.error.message);
      return resultado.data;
    },
    enabled: ligada && !!fichaId,
  });
}

export function useTransitarFichaMutation() {
  return useMutation({
    mutationFn: (entrada: Parameters<typeof transitarFichaAction>[0]) =>
      transitarFichaAction(entrada),
  });
}

export function useConcluirFichaMutation() {
  return useMutation({
    mutationFn: (entrada: { fichaId: string; cnpj: string }) => concluirFichaAction(entrada),
  });
}
