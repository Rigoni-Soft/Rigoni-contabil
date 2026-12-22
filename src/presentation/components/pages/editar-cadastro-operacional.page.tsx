import { Pilha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import {
  AbasDaTela,
  type AbaDaTelaView,
} from "@/presentation/components/molecules/abas-da-tela.component";
import { CabecalhoDeTela } from "@/presentation/components/molecules/cabecalho-de-tela.component";
import { CartaoDaTela } from "@/presentation/components/molecules/cartao-da-tela.component";
import { TelaDeTrabalhoTemplate } from "@/presentation/components/templates/tela-de-trabalho-template.component";

type EditarCadastroOperacionalPageProps = {
  header: React.ReactNode;
  titulo: string;
  formulario?: React.ReactNode;
  abas?: { itens: AbaDaTelaView[]; ativa: string };
  alteracoesContratuais?: React.ReactNode;
  responsavelDoSetor?: React.ReactNode;
  acompanhamentoRh?: React.ReactNode;
  observacoesRh?: React.ReactNode;
  origem?: React.ReactNode;
  acaoDeAlteracao?: React.ReactNode;
  documentos?: React.ReactNode;
  providencias?: React.ReactNode;
  voltarHref?: string;
};

export function EditarCadastroOperacionalPage({
  header,
  titulo,
  formulario,
  abas,
  alteracoesContratuais,
  responsavelDoSetor,
  acompanhamentoRh,
  observacoesRh,
  origem,
  acaoDeAlteracao,
  documentos,
  providencias,
  voltarHref = "/",
}: EditarCadastroOperacionalPageProps) {
  const vazia = ![
    alteracoesContratuais,
    responsavelDoSetor,
    formulario,
    origem,
    acaoDeAlteracao,
    documentos,
    providencias,
    acompanhamentoRh,
    observacoesRh,
  ].some(Boolean);
  return (
    <TelaDeTrabalhoTemplate
      header={header}
      largura="cadastro"
      cabecalho={<CabecalhoDeTela voltarHref={voltarHref} titulo={titulo} />}
      conteudo={
        <Pilha espaco={6}>
          {abas && <AbasDaTela rotulo="Seções do Cliente" abas={abas.itens} ativa={abas.ativa} />}
          {abas && vazia && <Texto variante="apoio">Nada a mostrar nesta aba.</Texto>}
          {alteracoesContratuais}
          {responsavelDoSetor}
          {formulario}
          {origem && <CartaoDaTela>{origem}</CartaoDaTela>}
          {acaoDeAlteracao}
          {documentos && <CartaoDaTela>{documentos}</CartaoDaTela>}
          {providencias && <CartaoDaTela>{providencias}</CartaoDaTela>}
          {(acompanhamentoRh || observacoesRh) && (
            <CartaoDaTela>
              {acompanhamentoRh}
              {observacoesRh}
            </CartaoDaTela>
          )}
        </Pilha>
      }
    />
  );
}
