"use client";

import { TrilhaDePassos } from "@/presentation/components/organisms/trilha-de-passos.component";

import { useFichaDoContexto } from "./ficha.context";
import type { PassoDoAssistente } from "./ficha.presenter";

export function TrilhaDaFichaContainer() {
  const { trilha, irPara, comOProspect, comOAdm } = useFichaDoContexto();
  if (comOProspect || comOAdm) return null;
  return (
    <TrilhaDePassos passos={trilha} aoEscolher={(id) => void irPara(id as PassoDoAssistente)} />
  );
}
