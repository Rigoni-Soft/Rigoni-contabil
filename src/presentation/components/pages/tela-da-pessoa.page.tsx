import { CabecalhoDeTela } from "@/presentation/components/molecules/cabecalho-de-tela.component";
import { TelaDeTrabalhoTemplate } from "@/presentation/components/templates/tela-de-trabalho-template.component";
import { ROTA_ADM_FUNCIONARIOS } from "@/shared/kernel/setores";

type TelaDaPessoaPageProps = {
  header: React.ReactNode;
  nav: React.ReactNode;
  titulo: string;
  conteudo: React.ReactNode;
};

export function TelaDaPessoaPage({ header, nav, titulo, conteudo }: TelaDaPessoaPageProps) {
  return (
    <TelaDeTrabalhoTemplate
      header={header}
      nav={nav}
      largura="conta"
      cabecalho={<CabecalhoDeTela voltarHref={ROTA_ADM_FUNCIONARIOS} titulo={titulo} />}
      conteudo={conteudo}
    />
  );
}
