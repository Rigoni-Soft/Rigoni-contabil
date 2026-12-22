import { CabecalhoDeTela } from "@/presentation/components/molecules/cabecalho-de-tela.component";
import { FalhaDeCarga } from "@/presentation/components/molecules/falha-de-carga.component";
import { TelaDeTrabalhoTemplate } from "@/presentation/components/templates/tela-de-trabalho-template.component";

type ProvidenciasEmAbertoPageProps = {
  header: React.ReactNode;
  nav: React.ReactNode;
  titulo: string;
  voltarHref: string;
  lista?: React.ReactNode;
  erro?: string;
  tentarNovamenteHref?: string;
};

export function ProvidenciasEmAbertoPage({
  header,
  nav,
  titulo,
  voltarHref,
  lista,
  erro,
  tentarNovamenteHref,
}: ProvidenciasEmAbertoPageProps) {
  return (
    <TelaDeTrabalhoTemplate
      header={header}
      nav={nav}
      largura="conteudo"
      cabecalho={
        <CabecalhoDeTela voltarHref={voltarHref} voltarRotulo="Societário" titulo={titulo} />
      }
      conteudo={
        erro ? <FalhaDeCarga texto={erro} tentarNovamenteHref={tentarNovamenteHref} /> : lista
      }
    />
  );
}
