"use client";

import { ListaComAnuncio } from "@/presentation/components/organisms/lista-com-anuncio.component";

import { AnuncioDaListaContext } from "./anuncio-da-lista.context";
import { useRegiaoDeAnuncio } from "./use-regiao-de-anuncio.hook";

export function AnuncioDaListaContainer({ children }: { children: React.ReactNode }) {
  const { anunciar, mensagem, refDaLista } = useRegiaoDeAnuncio();

  return (
    <AnuncioDaListaContext value={anunciar}>
      <ListaComAnuncio refDaLista={refDaLista} mensagem={mensagem}>
        {children}
      </ListaComAnuncio>
    </AnuncioDaListaContext>
  );
}
