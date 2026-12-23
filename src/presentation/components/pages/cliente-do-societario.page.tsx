import { Pilha } from "@/presentation/components/atoms/caixa.component";
import { CabecalhoDeTela } from "@/presentation/components/molecules/cabecalho-de-tela.component";
import { CartaoDaTela } from "@/presentation/components/molecules/cartao-da-tela.component";
import { TelaDeTrabalhoTemplate } from "@/presentation/components/templates/tela-de-trabalho-template.component";

type ClienteDoSocietarioPageProps = {
  header: React.ReactNode;
  titulo: string;
  voltarHref?: string;
  dados: React.ReactNode;
  origem?: React.ReactNode;
  acaoDeAlteracao?: React.ReactNode;
  documentos?: React.ReactNode;
  providencias?: React.ReactNode;
};

export function ClienteDoSocietarioPage({
  header,
  titulo,
  voltarHref = "/",
  dados,
  origem,
  acaoDeAlteracao,
  documentos,
  providencias,
}: ClienteDoSocietarioPageProps) {
  return (
    <TelaDeTrabalhoTemplate
      header={header}
      largura="cadastro"
      cabecalho={<CabecalhoDeTela voltarHref={voltarHref} titulo={titulo} />}
      conteudo={
        <Pilha espaco={6}>
          {dados}
          {origem && <CartaoDaTela>{origem}</CartaoDaTela>}
          {acaoDeAlteracao}
          {documentos && <CartaoDaTela>{documentos}</CartaoDaTela>}
          {providencias && <CartaoDaTela>{providencias}</CartaoDaTela>}
        </Pilha>
      }
    />
  );
}
