"use client";

import { ConclusaoDaFicha } from "@/presentation/components/organisms/conclusao-da-ficha.component";

import { useConclusaoDaFicha } from "./use-conclusao-da-ficha.hook";

export function ConclusaoDaFichaContainer() {
  const { visivel, ...conclusao } = useConclusaoDaFicha();
  return visivel ? <ConclusaoDaFicha {...conclusao} /> : null;
}
