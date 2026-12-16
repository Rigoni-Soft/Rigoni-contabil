"use client";

import { CartaoDaTela } from "@/presentation/components/molecules/cartao-da-tela.component";
import { ConclusaoDaFicha } from "@/presentation/components/organisms/conclusao-da-ficha.component";

import { useConclusaoDaFicha, type EntradaDaConclusao } from "./use-conclusao-da-ficha.hook";

export function ConclusaoDaFichaContainer(entrada: EntradaDaConclusao) {
  const conclusao = useConclusaoDaFicha(entrada);
  if (conclusao.hrefDoCliente) return <ConclusaoDaFicha {...conclusao} />;
  return (
    <CartaoDaTela>
      <ConclusaoDaFicha {...conclusao} />
    </CartaoDaTela>
  );
}
