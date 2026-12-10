"use client";

import { FichaContext } from "./ficha.context";
import { useFicha, type FichaDoAssistente } from "./use-ficha.hook";

export function FichaProviderContainer({
  ficha,
  children,
}: {
  ficha: FichaDoAssistente;
  children: React.ReactNode;
}) {
  return <FichaContext value={useFicha(ficha)}>{children}</FichaContext>;
}
