import { Fragment } from "react";

import { Caixa, Grade } from "@/presentation/components/atoms/caixa.component";
import { cn } from "@/presentation/lib/utils";

type DadoEmLista = { rotulo: string; valor: string | number };

type DadosEmListaProps = {
  dados: DadoEmLista[];
  className?: string;
};

export function DadosEmLista({ dados, className }: DadosEmListaProps) {
  return (
    <Grade colunas="rotuloValor" como="dl" className={cn("gap-x-4 gap-y-2 text-sm", className)}>
      {dados.map(({ rotulo, valor }) => (
        <Fragment key={rotulo}>
          <Caixa como="dt" className="text-muted-foreground">
            {rotulo}
          </Caixa>
          <Caixa como="dd" className="min-w-0 font-medium break-words text-foreground">
            {valor}
          </Caixa>
        </Fragment>
      ))}
    </Grade>
  );
}
