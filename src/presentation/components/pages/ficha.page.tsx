import { CabecalhoDeTela } from "@/presentation/components/molecules/cabecalho-de-tela.component";
import { FichaTemplate } from "@/presentation/components/templates/ficha-template.component";
import { TelaDeTrabalhoTemplate } from "@/presentation/components/templates/tela-de-trabalho-template.component";

type FichaPageProps = {
  header: React.ReactNode;
  nav?: React.ReactNode;
  titulo: string;
  voltarHref: string;
  trilha: React.ReactNode;
  acoes?: React.ReactNode;
  passo: React.ReactNode;
  linhaDoTempo?: React.ReactNode;
};

export function FichaPage({
  header,
  nav,
  titulo,
  voltarHref,
  trilha,
  acoes,
  passo,
  linhaDoTempo,
}: FichaPageProps) {
  return (
    <TelaDeTrabalhoTemplate
      header={header}
      nav={nav}
      largura="conteudo"
      cabecalho={<CabecalhoDeTela voltarHref={voltarHref} titulo={titulo} />}
      conteudo={
        <FichaTemplate trilha={trilha} acoes={acoes} passo={passo} linhaDoTempo={linhaDoTempo} />
      }
    />
  );
}
