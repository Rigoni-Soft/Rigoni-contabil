import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import type { FichaResumoDto } from "@/modules/fichas/application/dtos/ficha.dto";
import { listarFichasAction } from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";

import { fichasDaLista } from "./lista-de-fichas.presenter";
import { fichasKeys, type FiltroDeFichas } from "./lista-de-fichas.queries";

const ERRO_DA_LISTA = "Não foi possível carregar as Fichas. Tente novamente.";

export function useListaDeFichas(iniciais: FichaResumoDto[]) {
  const [tipo, aoMudarTipo] = useState("");
  const [estado, aoMudarEstado] = useState("");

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
    staleTime: 30_000,
  });

  return {
    fichas: fichasDaLista(consulta.data ?? []),
    tipo,
    estado,
    aoMudarTipo,
    aoMudarEstado,
    buscando: consulta.isFetching && (consulta.isPlaceholderData || !consulta.data),
    erro: consulta.isError ? ERRO_DA_LISTA : undefined,
  };
}
