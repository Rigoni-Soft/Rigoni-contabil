import { BotaoDeArquivo } from "@/presentation/components/atoms/botao-de-arquivo.component";
import { Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import {
  HistoricoDeVersoes,
  type VersaoDeDocumento,
} from "@/presentation/components/molecules/historico-de-versoes.component";
import { Button } from "@/presentation/components/ui/button";

export type LinhaDoDocumento = {
  chave: string;
  rotulo: string;
  rotuloAcessivel?: string;
  atual?: VersaoDeDocumento;
  anteriores: VersaoDeDocumento[];
  aoEscolher: (arquivo: File) => void;
  aoRemover?: () => void;
};

type LinhaDeDocumentoProps = {
  linha: LinhaDoDocumento;
  aceitar: string;
  ocupado: boolean;
};

export function LinhaDeDocumento({ linha, aceitar, ocupado }: LinhaDeDocumentoProps) {
  const { chave, rotulo, atual, anteriores, aoEscolher, aoRemover } = linha;
  const nomeDoItem = linha.rotuloAcessivel ?? rotulo;
  return (
    <Pilha espaco={1} className="px-3 py-2">
      <Linha alinhar="centro" justificar="entre" espaco={3} quebra>
        <Pilha espaco={1} className="min-w-0 flex-1 basis-56">
          <Texto como="span" variante="destaque">
            {rotulo}
          </Texto>
          {atual ? (
            <Texto variante="apoio" className="break-words tabular-nums">
              Anexado: {atual.nome} · versão {atual.versao} · {atual.tamanho} · {atual.quando}
            </Texto>
          ) : (
            <Texto variante="apoio">Pendente</Texto>
          )}
        </Pilha>
        <Linha alinhar="centro" espaco={2}>
          <BotaoDeArquivo
            id={`ficha-documento-${chave}`}
            rotulo={atual ? "Anexar nova versão" : "Anexar"}
            rotuloAcessivel={`${atual ? "Anexar nova versão de" : "Anexar"} ${nomeDoItem}`}
            aceitar={aceitar}
            ocupado={ocupado}
            onEscolher={aoEscolher}
          />
          {aoRemover && atual && (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={ocupado}
              aria-label={`Remover ${nomeDoItem}`}
              className="shrink-0"
              onClick={aoRemover}
            >
              Remover
            </Button>
          )}
        </Linha>
      </Linha>
      <HistoricoDeVersoes versoes={anteriores} />
    </Pilha>
  );
}
