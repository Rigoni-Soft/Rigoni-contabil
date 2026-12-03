import { createContext, useContext } from "react";

export type AnunciarNaLista = (mensagem: string, opcoes?: { focarLista?: boolean }) => void;

export const AnuncioDaListaContext = createContext<AnunciarNaLista>(() => undefined);

export const useAnuncioDaLista = () => useContext(AnuncioDaListaContext);
