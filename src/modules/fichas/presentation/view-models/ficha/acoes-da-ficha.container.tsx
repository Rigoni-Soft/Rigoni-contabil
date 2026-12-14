"use client";

import { AcoesDaFicha } from "@/presentation/components/organisms/acoes-da-ficha.component";

import { useAcoesDaFicha } from "./use-acoes-da-ficha.hook";

export function AcoesDaFichaContainer() {
  return <AcoesDaFicha {...useAcoesDaFicha()} />;
}
