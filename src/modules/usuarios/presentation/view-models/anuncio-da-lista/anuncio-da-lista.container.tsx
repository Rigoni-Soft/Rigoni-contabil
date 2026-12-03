"use client";

import { useCallback, useRef, useState } from "react";

import { ListaComAnuncio } from "@/presentation/components/organisms/lista-com-anuncio.component";

import { AnuncioDaListaContext, type AnunciarNaLista } from "./use-anuncio-da-lista.hook";

export function AnuncioDaListaContainer({ children }: { children: React.ReactNode }) {
  const [mensagem, setMensagem] = useState("");
  const lista = useRef<HTMLDivElement>(null);
  const anunciar = useCallback<AnunciarNaLista>((texto, opcoes) => {
    setMensagem(texto);
    if (opcoes?.focarLista) lista.current?.focus();
  }, []);

  return (
    <AnuncioDaListaContext value={anunciar}>
      <ListaComAnuncio refDaLista={lista} mensagem={mensagem}>
        {children}
      </ListaComAnuncio>
    </AnuncioDaListaContext>
  );
}
