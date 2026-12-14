import Link from "next/link";

import { Texto } from "@/presentation/components/atoms/texto.component";
import { CARTAO_CLICAVEL, MOLDURA_DO_CARTAO } from "@/presentation/lib/moldura-do-cartao";
import { cn } from "@/presentation/lib/utils";

type CardDeContagemProps = {
  href: string;
  titulo: string;
  quantidade: number;
  atual?: boolean;
};

export function CardDeContagem({ href, titulo, quantidade, atual = false }: CardDeContagemProps) {
  return (
    <Link
      href={href}
      aria-current={atual ? "page" : undefined}
      className={cn(
        MOLDURA_DO_CARTAO,
        CARTAO_CLICAVEL,
        "flex h-full min-h-11 items-center justify-between gap-3 p-4 aria-[current=page]:border-ring aria-[current=page]:bg-accent",
      )}
    >
      <Texto variante="corpo" como="span" className="font-semibold">
        {titulo}
      </Texto>
      <Texto variante="subtela" como="span" className="tabular-nums">
        {quantidade}
      </Texto>
    </Link>
  );
}
