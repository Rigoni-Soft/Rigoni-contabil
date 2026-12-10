import type { ReactNode } from "react";
import { Plus } from "lucide-react";

import { BotaoExcluir } from "@/presentation/components/atoms/botoes-de-acao.component";
import { Grade, Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { Button } from "@/presentation/components/ui/button";
import { focarNoProximoQuadro } from "@/presentation/lib/focar-no-proximo-quadro";

type LinhaDaListaRepetivel<T> = {
  item: T;
  indice: number;
  idDoCampo: (campo: string) => string;
  mudar: (parcial: Partial<T>) => void;
  remover: ReactNode;
};

type ListaRepetivelProps<T> = {
  itens: T[];
  aoMudar: (itens: T[]) => void;
  novo: T;
  idBase: string;
  campoInicial: string;
  nomeDoItem: string;
  vazio: string;
  linha: (props: LinhaDaListaRepetivel<T>) => ReactNode;
};

export function ListaRepetivel<T>({
  itens,
  aoMudar,
  novo,
  idBase,
  campoInicial,
  nomeDoItem,
  vazio,
  linha,
}: ListaRepetivelProps<T>) {
  const idAdicionar = `${idBase}-adicionar`;
  return (
    <Pilha espaco={4}>
      {itens.map((item, indice) => (
        <Grade key={indice} colunas="1>2>4" className="items-end gap-4">
          {linha({
            item,
            indice,
            idDoCampo: (campo) => `${idBase}-${indice}-${campo}`,
            mudar: (parcial) =>
              aoMudar(itens.map((atual, i) => (i === indice ? { ...atual, ...parcial } : atual))),
            remover: (
              <BotaoExcluir
                modo="icone"
                rotulo={`Remover ${nomeDoItem} ${indice + 1}`}
                onClick={() => {
                  aoMudar(itens.filter((_, i) => i !== indice));
                  focarNoProximoQuadro(idAdicionar);
                }}
              />
            ),
          })}
        </Grade>
      ))}
      {itens.length === 0 && <Texto variante="apoio">{vazio}</Texto>}
      <Linha>
        <Button
          id={idAdicionar}
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            aoMudar([...itens, { ...novo }]);
            focarNoProximoQuadro(`${idBase}-${itens.length}-${campoInicial}`);
          }}
        >
          <Plus aria-hidden="true" />
          Adicionar {nomeDoItem}
        </Button>
      </Linha>
    </Pilha>
  );
}
