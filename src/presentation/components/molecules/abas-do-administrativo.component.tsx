import Link from "next/link";

import { Linha } from "@/presentation/components/atoms/caixa.component";
import { classeDaAba } from "@/presentation/lib/classe-da-aba";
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
          className={cn("inline-flex items-center", classeDaAba(href === rotaAtual))}
        >
          {rotulo}
        </Link>
      ))}
    </Linha>
  );
}
