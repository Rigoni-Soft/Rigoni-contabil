import { Caixa, Linha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";

type Contagem = { rotulo: string; quantidade: number };

export function ContagensDoBloqueio({ contagens }: { contagens: Contagem[] }) {
  return (
    <Caixa como="dl" className="divide-y divide-border rounded-md border border-border">
      {contagens.map(({ rotulo, quantidade }) => (
        <Linha key={rotulo} justificar="entre" espaco={4} className="px-3 py-2">
          <Texto como="dt" variante="corpo">
            {rotulo}
          </Texto>
          <Texto como="dd" variante="destaque" className="tabular-nums">
            {quantidade}
          </Texto>
        </Linha>
      ))}
    </Caixa>
  );
}
