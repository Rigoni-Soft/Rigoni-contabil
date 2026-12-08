import { Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { LinkDeAcao } from "@/presentation/components/atoms/link-de-acao.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { ResumoDoSetorPage } from "@/presentation/components/pages/resumo-do-setor.page";
import { ROTA_ADM_FUNCIONARIOS, ROTA_ADM_SETORES } from "@/shared/kernel/setores";

type ResumoDoAdmPageProps = {
  header: React.ReactNode;
  nav: React.ReactNode;
  busca: React.ReactNode;
};

export function ResumoDoAdmPage({ header, nav, busca }: ResumoDoAdmPageProps) {
  return (
    <ResumoDoSetorPage
      header={header}
      nav={nav}
      acoes={
        <Linha como="nav" aria-label="Administrativo" espaco={2} quebra>
          <LinkDeAcao href={ROTA_ADM_SETORES}>Setores</LinkDeAcao>
          <LinkDeAcao href={ROTA_ADM_FUNCIONARIOS}>Funcionários e Líderes</LinkDeAcao>
        </Linha>
      }
      resumo={
        <Pilha espaco={6} como="section">
          <Texto como="h1" variante="tela">
            Resumo do setor
          </Texto>
          {busca}
        </Pilha>
      }
    />
  );
}
