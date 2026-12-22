"use client";

import { ListaDeFichas } from "@/presentation/components/organisms/lista-de-fichas.component";
import type { FichaResumoDto } from "@/modules/fichas/application/dtos/ficha.dto";
import {
  estadosParaOFiltro,
  tiposParaOFiltro,
} from "@/modules/fichas/presentation/view-models/ficha/ficha.presenter";

import { useListaDeFichas } from "./use-lista-de-fichas.hook";

export function ListaDeFichasContainer({
  iniciais,
  estadosDaFila,
  soAsDaLista,
  trabalhaAsPendentes,
}: {
  iniciais: FichaResumoDto[];
  estadosDaFila?: string[];
  soAsDaLista?: boolean;
  trabalhaAsPendentes?: boolean;
}) {
  return (
    <ListaDeFichas
      tipos={tiposParaOFiltro()}
      estados={estadosParaOFiltro().filter(
        ([estado]) => !estadosDaFila || estadosDaFila.includes(estado),
      )}
      {...useListaDeFichas(iniciais, estadosDaFila, trabalhaAsPendentes, soAsDaLista)}
    />
  );
}
