"use client";

import { AcaoDeNovaFicha } from "@/presentation/components/molecules/acao-de-nova-ficha.component";

import { useNovaFicha } from "./use-nova-ficha.hook";

export function NovaFichaContainer() {
  return <AcaoDeNovaFicha {...useNovaFicha()} />;
}
