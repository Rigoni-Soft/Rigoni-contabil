"use client";

import { Etiqueta } from "@/presentation/components/atoms/etiqueta.component";
import { AcoesDaFicha } from "@/presentation/components/organisms/acoes-da-ficha.component";
import { ConclusaoDaFicha } from "@/presentation/components/organisms/conclusao-da-ficha.component";

import { useFichaDoContexto } from "./ficha.context";
import { rotuloDoEstado } from "./ficha.presenter";
import { useAcoesDaFicha } from "./use-acoes-da-ficha.hook";
import { useConclusaoDaFicha } from "./use-conclusao-da-ficha.hook";

export function EtapaDaFichaContainer() {
  return <Etiqueta>{rotuloDoEstado(useFichaDoContexto().estado)}</Etiqueta>;
}

export function AcoesDaFichaContainer() {
  const acoes = useAcoesDaFicha();
  const { visivel, ...conclusao } = useConclusaoDaFicha();
  return (
    <AcoesDaFicha
      {...acoes}
      conclusao={visivel ? <ConclusaoDaFicha {...conclusao} /> : undefined}
    />
  );
}
