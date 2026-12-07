import { LinkDeAcao } from "@/presentation/components/atoms/link-de-acao.component";
import { AbasDoAdministrativo } from "@/presentation/components/molecules/abas-do-administrativo.component";
import { CabecalhoDeTela } from "@/presentation/components/molecules/cabecalho-de-tela.component";
import { TelaDeTrabalhoTemplate } from "@/presentation/components/templates/tela-de-trabalho-template.component";

type AdministrativoPageProps = {
  header: React.ReactNode;
  nav: React.ReactNode;
  rotaAtual: string;
  busca?: React.ReactNode;
  acao?: { href: string; rotulo: string };
  conteudo: React.ReactNode;
};

export function AdministrativoPage({
  header,
  nav,
  rotaAtual,
  busca,
  acao,
  conteudo,
}: AdministrativoPageProps) {
  return (
    <TelaDeTrabalhoTemplate
      header={header}
      nav={nav}
      largura="conteudo"
      cabecalho={
        <>
          <CabecalhoDeTela titulo="Administrativo" />
          <AbasDoAdministrativo rotaAtual={rotaAtual} />
        </>
      }
      conteudo={
        <>
          {busca}
          {acao && (
            <LinkDeAcao href={acao.href} variant="default" className="my-4">
              {acao.rotulo}
            </LinkDeAcao>
          )}
          {conteudo}
        </>
      }
    />
  );
}
