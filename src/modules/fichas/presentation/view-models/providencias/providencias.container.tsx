"use client";

import { ProvidenciasDaFicha } from "@/presentation/components/organisms/providencias-da-ficha.component";

import type { ProvidenciaParaMostrar } from "./providencias.presenter";
import type { AlvoDasProvidencias } from "./providencias.queries";
import { useProvidencias } from "./use-providencias.hook";

type ProvidenciasContainerProps = {
  alvo: AlvoDasProvidencias;
  itens: readonly ProvidenciaParaMostrar[];
  setores: { valor: string; rotulo: string }[];
  podeMarcar: boolean;
  faltamParaConcluir?: string[];
  apoio?: string;
};

export function ProvidenciasContainer({
  alvo,
  itens,
  setores,
  podeMarcar,
  faltamParaConcluir,
  apoio,
}: ProvidenciasContainerProps) {
  const providencias = useProvidencias({ alvo, itens, setores, podeMarcar });
  return (
    <ProvidenciasDaFicha apoio={apoio} faltamParaConcluir={faltamParaConcluir} {...providencias} />
  );
}
