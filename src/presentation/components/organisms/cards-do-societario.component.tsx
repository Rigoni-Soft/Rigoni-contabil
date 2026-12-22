import { Caixa, Grade, Pilha } from "@/presentation/components/atoms/caixa.component";
import { CardDeContagem } from "@/presentation/components/molecules/card-de-contagem.component";

type CardDoSocietario = { id: string; titulo: string; quantidade: number; href: string };

export function CardsDoSocietario({ cards }: { cards: CardDoSocietario[] }) {
  return (
    <Pilha espaco={2} como="nav" aria-label="Resumo do Societário">
      <Grade colunas="1>2>4" como="ul" className="gap-3">
        {cards.map(({ id, ...card }) => (
          <Caixa como="li" key={id}>
            <CardDeContagem {...card} />
          </Caixa>
        ))}
      </Grade>
    </Pilha>
  );
}
