import {
  useProvidenciar,
  type EntradaDoProvidenciar,
} from "@/modules/fichas/presentation/view-models/providencias/use-providenciar.hook";

import { useConclusaoDaFicha, type EntradaDaConclusao } from "./use-conclusao-da-ficha.hook";

export type EntradaDeProvidenciarEConcluir = {
  conclusao: EntradaDaConclusao;
  providencias: EntradaDoProvidenciar;
  faltamParaConcluir: string[];
};

export function useProvidenciarEConcluir({
  conclusao: entrada,
  providencias,
  faltamParaConcluir,
}: EntradaDeProvidenciarEConcluir) {
  const { gravar, recarregar, formulario } = useProvidenciar(providencias);
  const conclusao = useConclusaoDaFicha({
    ...entrada,
    antesDeConcluir: gravar,
    aoFalhar: recarregar,
  });
  const concluida = Boolean(conclusao.hrefDoCliente);
  return {
    conclusao,
    concluida,
    formulario:
      providencias.itens.length > 0
        ? {
            ...formulario,
            salvando: formulario.salvando || conclusao.concluindo,
            travado: concluida,
            faltamParaConcluir,
          }
        : undefined,
  };
}
