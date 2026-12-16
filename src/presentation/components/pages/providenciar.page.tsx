import { LinkDeAcao } from "@/presentation/components/atoms/link-de-acao.component";
import { CabecalhoDeTela } from "@/presentation/components/molecules/cabecalho-de-tela.component";
import { TelaDeTrabalhoTemplate } from "@/presentation/components/templates/tela-de-trabalho-template.component";

type ProvidenciarPageProps = {
  header: React.ReactNode;
  voltarHref: string;
  hrefDaFicha?: string;
  conteudo: React.ReactNode;
};

export function ProvidenciarPage({
  header,
  voltarHref,
  hrefDaFicha,
  conteudo,
}: ProvidenciarPageProps) {
  return (
    <TelaDeTrabalhoTemplate
      header={header}
      largura="cadastro"
      cabecalho={
        <CabecalhoDeTela
          voltarHref={voltarHref}
          titulo="Providenciar"
          acao={
            hrefDaFicha && (
              <LinkDeAcao href={hrefDaFicha} variant="ghost" size="sm">
                Ver formulário
              </LinkDeAcao>
            )
          }
        />
      }
      conteudo={conteudo}
    />
  );
}
