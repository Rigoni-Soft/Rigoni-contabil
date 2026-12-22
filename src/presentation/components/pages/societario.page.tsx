import { Pilha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { FalhaDeCarga } from "@/presentation/components/molecules/falha-de-carga.component";
import { TelaDeTrabalhoTemplate } from "@/presentation/components/templates/tela-de-trabalho-template.component";

type SocietarioPageProps = {
  header: React.ReactNode;
  nav: React.ReactNode;
  cards?: React.ReactNode;
  lista?: React.ReactNode;
  erro?: string;
  tentarNovamenteHref?: string;
};

export function SocietarioPage({
  header,
  nav,
  cards,
  lista,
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
        erro ? (
          <FalhaDeCarga texto={erro} tentarNovamenteHref={tentarNovamenteHref} />
        ) : (
          <Pilha espaco={8}>
            {cards}
            {lista}
          </Pilha>
        )
      }
    />
  );
}
