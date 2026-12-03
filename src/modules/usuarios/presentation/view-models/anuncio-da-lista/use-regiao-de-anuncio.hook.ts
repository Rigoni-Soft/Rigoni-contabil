import { useCallback, useRef, useState } from "react";

import type { AnunciarNaLista } from "./anuncio-da-lista.context";

export function useRegiaoDeAnuncio() {
  const [mensagem, setMensagem] = useState("");
  const refDaLista = useRef<HTMLDivElement>(null);
  const anunciar = useCallback<AnunciarNaLista>((texto, opcoes) => {
    setMensagem(texto);
    if (opcoes?.focarLista) refDaLista.current?.focus();
  }, []);

  return { anunciar, mensagem, refDaLista };
}
