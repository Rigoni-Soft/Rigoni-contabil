import { Pilha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { FalhaDeCarga } from "@/presentation/components/molecules/falha-de-carga.component";
import { TelaDeTrabalhoTemplate } from "@/presentation/components/templates/tela-de-trabalho-template.component";

type ResumoDoSetorPageProps = {
  header: React.ReactNode;
  nav: React.ReactNode;
  resumo?: React.ReactNode;
  comparativos?: React.ReactNode;
  acoes?: React.ReactNode;
  erro?: string;
  tentarNovamenteHref?: string;
};

export function ResumoDoSetorPage({
  header,
  nav,
  resumo,
  comparativos,
  acoes,
  erro,
  tentarNovamenteHref,
}: ResumoDoSetorPageProps) {
  return (
    <TelaDeTrabalhoTemplate
      header={header}
      nav={nav}
      largura="conteudo"
      cabecalho={
        erro && (
          <Texto como="h1" variante="tela" className="mb-6">
            Não foi possível carregar o resumo do setor
          </Texto>
        )
      }
      conteudo={
        erro ? (
          <FalhaDeCarga texto={erro} tentarNovamenteHref={tentarNovamenteHref} />
        ) : (
          <Pilha espaco={8}>
            {acoes}
            {resumo}
            {comparativos}
          </Pilha>
        )
      }
    />
  );
}
