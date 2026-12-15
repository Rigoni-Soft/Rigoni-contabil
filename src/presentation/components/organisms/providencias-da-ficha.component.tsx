import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { Caixa, Pilha } from "@/presentation/components/atoms/caixa.component";
import { ListaComDivisores } from "@/presentation/components/atoms/lista-com-divisores.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import {
  FormularioDeProvidencia,
  type ValoresDaProvidencia,
} from "@/presentation/components/molecules/formulario-de-providencia.component";
import {
  LinhaDeProvidencia,
  type ProvidenciaNaLista,
} from "@/presentation/components/molecules/linha-de-providencia.component";

export type GrupoDeProvidencias = { titulo: string; providencias: ProvidenciaNaLista[] };

export type ProvidenciaEmEdicao = {
  chave: string;
  valores: ValoresDaProvidencia;
  aoMudar: (parcial: Partial<ValoresDaProvidencia>) => void;
  opcoesDeEstado: { valor: string; rotulo: string }[];
  rotuloDoValor?: string;
  opcoesDeSetor?: { valor: string; rotulo: string }[];
  salvando: boolean;
  erro?: string;
  aoSalvar: () => void;
  aoCancelar: () => void;
};

type ProvidenciasDaFichaProps = {
  titulo?: string;
  apoio?: string;
  grupos: GrupoDeProvidencias[];
  faltamParaConcluir?: string[];
  emEdicao?: ProvidenciaEmEdicao;
  aoEditar?: (chave: string) => void;
  chaveParaFocar?: string;
};

export function ProvidenciasDaFicha({
  titulo = "Providências",
  apoio,
  grupos,
  faltamParaConcluir = [],
  emEdicao,
  aoEditar,
  chaveParaFocar,
}: ProvidenciasDaFichaProps) {
  return (
    <Pilha espaco={4} como="section" aria-labelledby="providencias-titulo">
      <Pilha espaco={1}>
        <Texto como="h2" variante="subtela" id="providencias-titulo">
          {titulo}
        </Texto>
        {apoio && <Texto variante="apoio">{apoio}</Texto>}
      </Pilha>
      {faltamParaConcluir.length > 0 && (
        <AvisoDeStatus
          tipo="atencao"
          legivel
          texto={`Faltam para concluir: ${faltamParaConcluir.join(", ")}.`}
        />
      )}
      {grupos.length === 0 && <Texto variante="apoio">Nenhuma providência por aqui.</Texto>}
      {grupos.map((grupo) => (
        <Pilha espaco={2} key={grupo.titulo}>
          <Texto como="h3" variante="rotuloDeSecao">
            {grupo.titulo}
          </Texto>
          <ListaComDivisores cartao>
            {grupo.providencias.map((providencia) => (
              <Caixa como="li" key={providencia.chave}>
                {emEdicao?.chave === providencia.chave ? (
                  <FormularioDeProvidencia
                    id={`providencia-${providencia.chave}`}
                    nome={providencia.nome}
                    {...emEdicao}
                  />
                ) : (
                  <LinhaDeProvidencia
                    providencia={providencia}
                    aoEditar={aoEditar && (() => aoEditar(providencia.chave))}
                    focarEditar={chaveParaFocar === providencia.chave}
                  />
                )}
              </Caixa>
            ))}
          </ListaComDivisores>
        </Pilha>
      ))}
    </Pilha>
  );
}
