import { CabecalhoDeTela } from "@/presentation/components/molecules/cabecalho-de-tela.component";
import { TelaDeTrabalhoTemplate } from "@/presentation/components/templates/tela-de-trabalho-template.component";

type NovaTransferenciaPageProps = {
  header: React.ReactNode;
  nav?: React.ReactNode;
  voltarHref: string;
  formulario: React.ReactNode;
};

export function NovaTransferenciaPage({
  header,
  nav,
  voltarHref,
  formulario,
}: NovaTransferenciaPageProps) {
  return (
    <TelaDeTrabalhoTemplate
      header={header}
      nav={nav}
      largura="cadastro"
      cabecalho={<CabecalhoDeTela voltarHref={voltarHref} titulo="Formulário de transferência" />}
      conteudo={formulario}
    />
  );
}
