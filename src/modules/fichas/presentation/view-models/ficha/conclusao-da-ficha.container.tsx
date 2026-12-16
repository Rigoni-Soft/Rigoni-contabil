"use client";

import { Pilha } from "@/presentation/components/atoms/caixa.component";
import { CartaoDaTela } from "@/presentation/components/molecules/cartao-da-tela.component";
import { ConclusaoDaFicha } from "@/presentation/components/organisms/conclusao-da-ficha.component";
import { FormularioDeProvidencias } from "@/presentation/components/organisms/formulario-de-providencias.component";
import {
  useProvidenciar,
  type EntradaDoProvidenciar,
} from "@/modules/fichas/presentation/view-models/providencias/use-providenciar.hook";

import { useConclusaoDaFicha, type EntradaDaConclusao } from "./use-conclusao-da-ficha.hook";

type ConclusaoDaFichaContainerProps = {
  conclusao: EntradaDaConclusao;
  providencias: EntradaDoProvidenciar;
  faltamParaConcluir: string[];
};

export function ConclusaoDaFichaContainer({
  conclusao: entrada,
  providencias,
  faltamParaConcluir,
}: ConclusaoDaFichaContainerProps) {
  const { gravar, recarregar, formulario } = useProvidenciar(providencias);
  const conclusao = useConclusaoDaFicha({
    ...entrada,
    antesDeConcluir: gravar,
    aoFalhar: recarregar,
  });
  const concluida = Boolean(conclusao.hrefDoCliente);
  return (
    <Pilha espaco={6}>
      {providencias.itens.length > 0 && (
        <FormularioDeProvidencias
          {...formulario}
          salvando={formulario.salvando || conclusao.concluindo}
          travado={concluida}
          faltamParaConcluir={faltamParaConcluir}
        />
      )}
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
