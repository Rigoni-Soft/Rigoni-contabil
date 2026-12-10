import { createContext, useContext } from "react";

import type { useFicha } from "./use-ficha.hook";

export type FichaDoContexto = ReturnType<typeof useFicha>;

export const FichaContext = createContext<FichaDoContexto | null>(null);

export function useFichaDoContexto(): FichaDoContexto {
  const valor = useContext(FichaContext);
  if (!valor) throw new Error("useFichaDoContexto fora do FichaProvider.");
  return valor;
}
