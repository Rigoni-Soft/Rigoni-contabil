import { Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { LinkDeAcao } from "@/presentation/components/atoms/link-de-acao.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { TelaDeTrabalhoTemplate } from "@/presentation/components/templates/tela-de-trabalho-template.component";
import { ROTA_FICHAS } from "@/shared/kernel/rotas";
import { ROTA_ADM_FUNCIONARIOS, ROTA_ADM_SETORES } from "@/shared/kernel/setores";

type ResumoDoAdmPageProps = {
  header: React.ReactNode;
  nav: React.ReactNode;
  busca: React.ReactNode;
  semSetores?: boolean;
  comFormularios?: boolean;
};

export function ResumoDoAdmPage({
  header,
  nav,
  busca,
  semSetores,
  comFormularios,
}: ResumoDoAdmPageProps) {
  return (
    <TelaDeTrabalhoTemplate
      header={header}
      nav={nav}
      largura="conteudo"
      conteudo={
        <Pilha espaco={8}>
          <Linha como="nav" aria-label="Administrativo" espaco={2} quebra>
            {!semSetores && <LinkDeAcao href={ROTA_ADM_SETORES}>Setores</LinkDeAcao>}
            <LinkDeAcao href={ROTA_ADM_FUNCIONARIOS}>Funcionários e Líderes</LinkDeAcao>
            {comFormularios && <LinkDeAcao href={ROTA_FICHAS}>Formulários</LinkDeAcao>}
          </Linha>
          <Pilha espaco={6} como="section">
            <Texto como="h1" variante="tela">
              Resumo do setor
            </Texto>
            {busca}
          </Pilha>
        </Pilha>
      }
    />
  );
}
