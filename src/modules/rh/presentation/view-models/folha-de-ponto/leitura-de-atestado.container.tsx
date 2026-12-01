"use client";

import { LeituraDeAtestado } from "@/presentation/components/organisms/leitura-de-atestado.component";

import { useLeituraDeAtestado, type Props } from "./use-leitura-de-atestado.hook";

export function LeituraDeAtestadoContainer(props: Props) {
  return <LeituraDeAtestado {...useLeituraDeAtestado(props)} />;
}
