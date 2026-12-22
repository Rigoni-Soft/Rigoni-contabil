"use client";

import { Pilha } from "@/presentation/components/atoms/caixa.component";
import { CartaoDaTela } from "@/presentation/components/molecules/cartao-da-tela.component";
import { ConclusaoDaFicha } from "@/presentation/components/organisms/conclusao-da-ficha.component";
import { FormularioDeProvidencias } from "@/presentation/components/organisms/formulario-de-providencias.component";

import {
  useProvidenciarEConcluir,
  type EntradaDeProvidenciarEConcluir,
} from "./use-providenciar-e-concluir.hook";

export function ConclusaoDaFichaContainer(entrada: EntradaDeProvidenciarEConcluir) {
  const { conclusao, concluida, formulario } = useProvidenciarEConcluir(entrada);
  return (
    <Pilha espaco={6}>
      {formulario && <FormularioDeProvidencias {...formulario} />}
      {concluida ? (
        <ConclusaoDaFicha {...conclusao} />
      ) : (
        <CartaoDaTela>
          <ConclusaoDaFicha {...conclusao} />
        </CartaoDaTela>
      )}
    </Pilha>
  );
}
