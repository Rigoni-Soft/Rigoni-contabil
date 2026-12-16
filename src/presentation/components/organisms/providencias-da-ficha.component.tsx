import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { Caixa, Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { LinkDeAcao } from "@/presentation/components/atoms/link-de-acao.component";
import { ListaComDivisores } from "@/presentation/components/atoms/lista-com-divisores.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import {
  LinhaDeProvidencia,
  type ProvidenciaNaLista,
} from "@/presentation/components/molecules/linha-de-providencia.component";

export type GrupoDeProvidencias = { titulo: string; providencias: ProvidenciaNaLista[] };

type ProvidenciasDaFichaProps = {
  apoio?: string;
  hrefDeProvidenciar: string;
  grupos: GrupoDeProvidencias[];
  faltamParaConcluir?: string[];
};

export function ProvidenciasDaFicha({
  apoio,
  hrefDeProvidenciar,
  grupos,
  faltamParaConcluir = [],
}: ProvidenciasDaFichaProps) {
  return (
    <Pilha espaco={4} como="section" aria-labelledby="providencias-titulo">
      <Pilha espaco={1}>
        <Linha espaco={3} alinhar="centro" justificar="entre" quebra>
          <Texto como="h2" variante="subtela" id="providencias-titulo">
            Providências
          </Texto>
          <LinkDeAcao href={hrefDeProvidenciar}>Providenciar</LinkDeAcao>
        </Linha>
        {apoio && <Texto variante="apoio">{apoio}</Texto>}
      </Pilha>
      {faltamParaConcluir.length > 0 && (
        <AvisoDeStatus
          tipo="atencao"
          legivel
          texto={`Faltam para concluir: ${faltamParaConcluir.join(", ")}.`}
        />
      )}
      {grupos.map((grupo) => (
        <Pilha espaco={2} key={grupo.titulo}>
          <Texto como="h3" variante="rotuloDeSecao">
            {grupo.titulo}
          </Texto>
          <ListaComDivisores cartao>
            {grupo.providencias.map((providencia) => (
              <Caixa como="li" key={providencia.chave}>
                <LinhaDeProvidencia providencia={providencia} />
              </Caixa>
            ))}
          </ListaComDivisores>
        </Pilha>
      ))}
    </Pilha>
  );
}
