import { CabecalhoDeTela } from "@/presentation/components/molecules/cabecalho-de-tela.component";
import { FichaTemplate } from "@/presentation/components/templates/ficha-template.component";
import { TelaDeTrabalhoTemplate } from "@/presentation/components/templates/tela-de-trabalho-template.component";

type FichaPageProps = {
  header: React.ReactNode;
  nav?: React.ReactNode;
  titulo: string;
  voltarHref: string;
  etapa?: React.ReactNode;
  acaoDoTitulo?: React.ReactNode;
  trilha: React.ReactNode;
  acoes?: React.ReactNode;
  passo: React.ReactNode;
  providencias?: React.ReactNode;
  linhaDoTempo?: React.ReactNode;
};

export function FichaPage({
  header,
  nav,
  titulo,
  voltarHref,
  etapa,
  acaoDoTitulo,
  trilha,
  acoes,
  passo,
  providencias,
  linhaDoTempo,
}: FichaPageProps) {
  return (
    <TelaDeTrabalhoTemplate
      header={header}
      nav={nav}
      largura="ficha"
      cabecalho={
        <CabecalhoDeTela
          voltarHref={voltarHref}
          titulo={titulo}
          etiqueta={etapa}
          acao={acaoDoTitulo}
        />
      }
      conteudo={
        <FichaTemplate
          trilha={trilha}
          acoes={acoes}
          passo={passo}
          providencias={providencias}
          linhaDoTempo={linhaDoTempo}
        />
      }
    />
  );
}
