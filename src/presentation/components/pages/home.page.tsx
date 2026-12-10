import { Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { LinkDeAcao } from "@/presentation/components/atoms/link-de-acao.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { TelaDeTrabalhoTemplate } from "@/presentation/components/templates/tela-de-trabalho-template.component";
import { ROTA_FICHAS } from "@/shared/kernel/rotas";

type HomePageProps = {
  header: React.ReactNode;
  nav: React.ReactNode;
  busca: React.ReactNode;
  comFormularios?: boolean;
};

export function HomePage({ header, nav, busca, comFormularios }: HomePageProps) {
  return (
    <TelaDeTrabalhoTemplate
      header={header}
      nav={nav}
      largura="conteudo"
      cabecalho={
        <Texto como="h1" variante="somenteLeitor">
          Busca de clientes
        </Texto>
      }
      conteudo={
        comFormularios ? (
          <Pilha espaco={8}>
            <Linha como="nav" aria-label="Formulários" espaco={2} quebra>
              <LinkDeAcao href={ROTA_FICHAS}>Formulários</LinkDeAcao>
            </Linha>
            {busca}
          </Pilha>
        ) : (
          busca
        )
      }
    />
  );
}
