import { Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { TelaDeTrabalhoTemplate } from "@/presentation/components/templates/tela-de-trabalho-template.component";

type FichasPageProps = {
  header: React.ReactNode;
  nav?: React.ReactNode;
  acao: React.ReactNode;
  filtro?: React.ReactNode;
  conteudo: React.ReactNode;
};

export function FichasPage({ header, nav, acao, filtro, conteudo }: FichasPageProps) {
  return (
    <TelaDeTrabalhoTemplate
      header={header}
      nav={nav}
      largura="conteudo"
      cabecalho={
        <Linha alinhar="centro" justificar="entre" espaco={4} quebra className="mb-6">
          <Texto como="h1" variante="tela">
            Formulários
          </Texto>
          {acao}
        </Linha>
      }
      conteudo={
        <Pilha espaco={6}>
          {filtro}
          {conteudo}
        </Pilha>
      }
    />
  );
}
