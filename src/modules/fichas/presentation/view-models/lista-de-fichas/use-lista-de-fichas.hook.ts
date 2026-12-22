import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { useTermoDeBuscaAdiado } from "@/presentation/view-models/busca/use-termo-de-busca-adiado.hook";
import type { FichaResumoDto } from "@/modules/fichas/application/dtos/ficha.dto";
import {
  buscarFichasAction,
  listarFichasAction,
} from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";
import { TAMANHO_MINIMO_DO_TERMO_DE_BUSCA } from "@/shared/kernel/texto";

import { fichasDaBusca, fichasDaLista } from "./lista-de-fichas.presenter";
import { fichasKeys, type FiltroDeFichas } from "./lista-de-fichas.queries";

const ERRO_DA_LISTA = "Não foi possível carregar os formulários. Tente novamente.";
const ERRO_DA_BUSCA = "Não foi possível buscar os formulários. Tente novamente.";

export function useListaDeFichas(
  iniciais: FichaResumoDto[],
  estadosDaFila?: string[],
  trabalhaAsPendentes = false,
  soAsDaLista = false,
) {
  const [tipo, aoMudarTipo] = useState("");
  const [estado, aoMudarEstado] = useState("");
  const [termo, aoMudarTermo] = useState("");
  const termoAdiado = useTermoDeBuscaAdiado(termo);
  const buscandoPorTermo = termoAdiado.length >= TAMANHO_MINIMO_DO_TERMO_DE_BUSCA;

  const filtro: FiltroDeFichas = { tipo: tipo || undefined, estado: estado || undefined };
  const semFiltro = !filtro.tipo && !filtro.estado;

  const consulta = useQuery({
    queryKey: fichasKeys.lista(filtro),
    queryFn: async () => {
      const resultado = await listarFichasAction(filtro);
      if (!resultado.ok) throw new Error(resultado.error.message);
      return resultado.data;
    },
    initialData: semFiltro ? iniciais : undefined,
    placeholderData: keepPreviousData,
    enabled: !estadosDaFila,
    staleTime: 30_000,
  });

  const busca = useQuery({
    queryKey: fichasKeys.busca(termoAdiado),
    queryFn: async () => {
      const resultado = await buscarFichasAction({ termo: termoAdiado });
      if (!resultado.ok) throw new Error(resultado.error.message);
      return resultado.data[0]?.itens ?? [];
    },
    enabled: buscandoPorTermo,
    staleTime: 30_000,
  });

  const naFila = (ficha: { tipo?: string; estado?: string }) =>
    !estadosDaFila ||
    (estadosDaFila.includes(ficha.estado ?? "") &&
      (!filtro.estado || ficha.estado === filtro.estado));
  const listadas = estadosDaFila
    ? iniciais.filter((ficha) => naFila(ficha) && (!filtro.tipo || ficha.tipo === filtro.tipo))
    : (consulta.data ?? []);

  return {
    fichas: buscandoPorTermo
      ? fichasDaBusca(
          (busca.data ?? []).filter(
            (item) =>
              naFila(item.dados ?? {}) &&
              (!soAsDaLista || iniciais.some((ficha) => ficha.id === item.id)),
          ),
          trabalhaAsPendentes,
        )
      : fichasDaLista(listadas, trabalhaAsPendentes),
    tipo,
    estado,
    termo,
    aoMudarTipo,
    aoMudarEstado,
    aoMudarTermo,
    buscando: buscandoPorTermo
      ? busca.isFetching
      : consulta.isFetching && (consulta.isPlaceholderData || !consulta.data),
    erro: (buscandoPorTermo ? busca : consulta).isError
      ? buscandoPorTermo
        ? ERRO_DA_BUSCA
        : ERRO_DA_LISTA
      : undefined,
  };
}
