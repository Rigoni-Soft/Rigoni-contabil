import Link from "next/link";

import { Caixa, Linha } from "@/presentation/components/atoms/caixa.component";
import { cn } from "@/presentation/lib/utils";

export type AbaDaTelaView = { valor: string; rotulo: string; href: string };

type AbasDaTelaProps = {
  rotulo: string;
  abas: AbaDaTelaView[];
  ativa: string;
};

export function AbasDaTela({ rotulo, abas, ativa }: AbasDaTelaProps) {
  return (
    <Caixa como="nav" aria-label={rotulo}>
      <Linha espaco={1} className="flex-wrap border-b border-border">
        {abas.map(({ valor, rotulo: texto, href }) => (
          <Link
            key={valor}
            href={href}
            replace
            aria-current={valor === ativa ? "page" : undefined}
            className={cn(
              "-mb-px inline-flex min-h-11 items-center border-b-2 px-3 py-2 text-sm font-medium",
              "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              valor === ativa
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {texto}
          </Link>
        ))}
      </Linha>
    </Caixa>
  );
}
