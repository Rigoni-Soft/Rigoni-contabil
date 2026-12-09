import { useEffect, useState } from "react";

import { ESPERA_DO_TERMO_DE_BUSCA_MS } from "@/shared/kernel/texto";

export function useTermoDeBuscaAdiado(termo: string): string {
  const [adiado, setAdiado] = useState("");
  const limpo = termo.trim();

  useEffect(() => {
    const timer = setTimeout(() => setAdiado(limpo), ESPERA_DO_TERMO_DE_BUSCA_MS);
    return () => clearTimeout(timer);
  }, [limpo]);

  return limpo === "" ? "" : adiado;
}
