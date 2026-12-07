import Link from "next/link";

import { Linha } from "@/presentation/components/atoms/caixa.component";
import { cn } from "@/presentation/lib/utils";
import { ROTA_ADM_FUNCIONARIOS, ROTA_ADM_SETORES } from "@/shared/kernel/setores";

const ABAS = [
  { href: ROTA_ADM_SETORES, rotulo: "Setores" },
  { href: ROTA_ADM_FUNCIONARIOS, rotulo: "Funcionários e Líderes" },
];

export function AbasDoAdministrativo({ rotaAtual }: { rotaAtual: string }) {
  return (
    <Linha
      como="nav"
      aria-label="Administrativo"
      espaco={1}
      className="mb-6 border-b border-border"
    >
      {ABAS.map(({ href, rotulo }) => (
        <Link
          key={href}
          href={href}
          aria-current={href === rotaAtual ? "page" : undefined}
          className={cn(
            "-mb-px inline-flex items-center border-b-2 px-3 py-2 text-sm font-medium pointer-coarse:min-h-11",
            "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
            href === rotaAtual
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          {rotulo}
        </Link>
      ))}
    </Linha>
  );
}
