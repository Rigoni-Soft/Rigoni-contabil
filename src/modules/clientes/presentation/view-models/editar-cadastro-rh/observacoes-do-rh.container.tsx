"use client";

import { ObservacoesDoRh } from "@/presentation/components/organisms/observacoes-do-rh.component";

import { useObservacoesDoRh, type Props } from "./use-observacoes-do-rh.hook";

export function ObservacoesDoRhContainer(props: Props) {
  return <ObservacoesDoRh {...useObservacoesDoRh(props)} />;
}
