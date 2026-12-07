import { AbasDoAdministrativo } from "@/presentation/components/molecules/abas-do-administrativo.component";
import { CabecalhoDeTela } from "@/presentation/components/molecules/cabecalho-de-tela.component";
import { TelaDeTrabalhoTemplate } from "@/presentation/components/templates/tela-de-trabalho-template.component";

type AdministrativoPageProps = {
  header: React.ReactNode;
  nav: React.ReactNode;
  rotaAtual: string;
  conteudo: React.ReactNode;
};

export function AdministrativoPage({ header, nav, rotaAtual, conteudo }: AdministrativoPageProps) {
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
      conteudo={conteudo}
    />
  );
}
