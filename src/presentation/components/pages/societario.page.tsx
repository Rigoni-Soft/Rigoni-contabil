import { Pilha } from "@/presentation/components/atoms/caixa.component";
import { LinkDeAcao } from "@/presentation/components/atoms/link-de-acao.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { FalhaDeCarga } from "@/presentation/components/molecules/falha-de-carga.component";
import { TelaDeTrabalhoTemplate } from "@/presentation/components/templates/tela-de-trabalho-template.component";

type SocietarioPageProps = {
  header: React.ReactNode;
  nav: React.ReactNode;
  busca: React.ReactNode;
  formularios?: React.ReactNode;
  cards?: React.ReactNode;
  providenciasHref: string;
  erro?: string;
  tentarNovamenteHref?: string;
};

export function SocietarioPage({
  header,
  nav,
  busca,
  formularios,
  cards,
  providenciasHref,
  erro,
  tentarNovamenteHref,
}: SocietarioPageProps) {
  return (
    <TelaDeTrabalhoTemplate
      header={header}
      nav={nav}
      largura="conteudo"
      cabecalho={
        <Texto como="h1" variante="tela" className="mb-6">
          Societário
        </Texto>
      }
      conteudo={
        <Pilha espaco={8}>
          {busca}
          <Pilha espaco={4} como="section" aria-labelledby="resumo-do-societario">
            <Texto como="h2" variante="somenteLeitor" id="resumo-do-societario">
              Resumo
            </Texto>
            {erro ? (
              <FalhaDeCarga texto={erro} tentarNovamenteHref={tentarNovamenteHref} />
            ) : (
              <>
                {cards}
                <LinkDeAcao href={providenciasHref} variant="link" className="self-start">
                  Ver providências em aberto
                </LinkDeAcao>
              </>
            )}
          </Pilha>
          {formularios}
        </Pilha>
      }
    />
  );
}
