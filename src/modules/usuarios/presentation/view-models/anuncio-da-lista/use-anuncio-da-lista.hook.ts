import { createContext, useCallback, useContext, useRef, useState } from "react";

export type AnunciarNaLista = (mensagem: string, opcoes?: { focarLista?: boolean }) => void;

export const AnuncioDaListaContext = createContext<AnunciarNaLista>(() => undefined);

export const useAnuncioDaLista = () => useContext(AnuncioDaListaContext);

export function useRegiaoDeAnuncio() {
  const [mensagem, setMensagem] = useState("");
  const refDaLista = useRef<HTMLDivElement>(null);
  const anunciar = useCallback<AnunciarNaLista>((texto, opcoes) => {
    setMensagem(texto);
    if (opcoes?.focarLista) refDaLista.current?.focus();
  }, []);

  return { anunciar, mensagem, refDaLista };
}
