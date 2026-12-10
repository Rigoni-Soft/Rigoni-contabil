import type { ReactNode } from "react";
import { Plus } from "lucide-react";

import { BotaoExcluir } from "@/presentation/components/atoms/botoes-de-acao.component";
import { Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { Button } from "@/presentation/components/ui/button";
import { Label } from "@/presentation/components/ui/label";
import { focarNoProximoQuadro } from "@/presentation/lib/focar-no-proximo-quadro";

export const CAMPO_DA_LINHA = "min-w-[10rem] flex-1 gap-1";

type LinhaDaListaRepetivel<T> = {
  item: T;
  indice: number;
  idDoCampo: (campo: string) => string;
  mudar: (parcial: Partial<T>) => void;
  remover: ReactNode;
};

type ItensRepetiveis<T> = {
  itens: T[];
  aoMudar: (itens: T[]) => void;
  novo: T;
  idBase: string;
  campoInicial: string;
  nomeDoItem: string;
};

type ListaRepetivelProps<T> = ItensRepetiveis<T> & {
  vazio: string;
  linha: (props: LinhaDaListaRepetivel<T>) => ReactNode;
};

const idDoBotaoAdicionar = (idBase: string) => `${idBase}-adicionar`;

export function CelulaDeAcoes({ children }: { children: ReactNode }) {
  return (
    <Pilha espaco="campo">
      <Label aria-hidden="true" className="invisible max-sm:hidden">
        &nbsp;
      </Label>
      <Linha alinhar="centro" espaco={3} className="h-9 pointer-coarse:h-11">
        {children}
      </Linha>
    </Pilha>
  );
}

export function BotaoAdicionarItem<T>({
  itens,
  aoMudar,
  novo,
  idBase,
  campoInicial,
  nomeDoItem,
}: ItensRepetiveis<T>) {
  return (
    <Button
      id={idDoBotaoAdicionar(idBase)}
      type="button"
      variant="ghost"
      size="sm"
      onClick={() => {
        aoMudar([...itens, { ...novo }]);
        focarNoProximoQuadro(`${idBase}-${itens.length}-${campoInicial}`);
      }}
    >
      <Plus className="size-4" aria-hidden="true" />
      Adicionar {nomeDoItem}
    </Button>
  );
}

export function ListaRepetivel<T>({
  itens,
  aoMudar,
  idBase,
  nomeDoItem,
  vazio,
  linha,
}: ListaRepetivelProps<T>) {
  return (
    <Pilha espaco={3}>
      {itens.map((item, indice) => (
        <Linha
          key={indice}
          alinhar="inicio"
          espaco={3}
          quebra
          role="group"
          aria-label={`${nomeDoItem.charAt(0).toUpperCase()}${nomeDoItem.slice(1)} ${indice + 1}`}
          className="rounded-md border border-border p-3"
        >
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
                  focarNoProximoQuadro(idDoBotaoAdicionar(idBase));
                }}
              />
            ),
          })}
        </Linha>
      ))}
      {itens.length === 0 && <Texto variante="apoio">{vazio}</Texto>}
    </Pilha>
  );
}
