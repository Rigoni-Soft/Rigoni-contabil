"use client";

import { Etiqueta } from "@/presentation/components/atoms/etiqueta.component";
import { AcoesDaFicha } from "@/presentation/components/organisms/acoes-da-ficha.component";

import { useFichaDoContexto } from "./ficha.context";
import { rotuloDoEstado } from "./ficha.presenter";
import { useAcoesDaFicha } from "./use-acoes-da-ficha.hook";

export function EtapaDaFichaContainer() {
  return <Etiqueta>{rotuloDoEstado(useFichaDoContexto().estado)}</Etiqueta>;
}

export function AcoesDaFichaContainer() {
  return <AcoesDaFicha {...useAcoesDaFicha()} />;
}
