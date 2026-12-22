import { Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { Etiqueta } from "@/presentation/components/atoms/etiqueta.component";
import { PrazoDaProvidencia } from "@/presentation/components/atoms/prazo-da-providencia.component";
import { Texto } from "@/presentation/components/atoms/texto.component";

export type ProvidenciaNaLista = {
  chave: string;
  nome: string;
  estadoRotulo: string;
  detalhes: string[];
  observacao: string | null;
  prazo: { texto: string; vencida: boolean } | null;
};

export function LinhaDeProvidencia({ providencia }: { providencia: ProvidenciaNaLista }) {
  const { nome, estadoRotulo, detalhes, observacao, prazo } = providencia;
  return (
    <Linha alinhar="centro" justificar="entre" espaco={3} quebra className="px-3 py-2">
      <Pilha espaco={1} className="min-w-0 flex-1 basis-56">
        <Texto como="span" variante="destaque">
          {nome}
        </Texto>
        {detalhes.length > 0 && (
          <Texto variante="apoio" className="break-words tabular-nums">
            {detalhes.join(" · ")}
          </Texto>
        )}
        {observacao && (
          <Texto variante="apoio" className="break-words">
            {observacao}
          </Texto>
        )}
      </Pilha>
      <Linha alinhar="centro" espaco={2} quebra>
        {prazo && <PrazoDaProvidencia texto={prazo.texto} vencida={prazo.vencida} />}
        <Etiqueta>{estadoRotulo}</Etiqueta>
      </Linha>
    </Linha>
  );
}
