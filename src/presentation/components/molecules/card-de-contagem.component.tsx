import Link from "next/link";

import { Texto } from "@/presentation/components/atoms/texto.component";
import { CARTAO_CLICAVEL } from "@/presentation/lib/moldura-do-cartao";
import { cn } from "@/presentation/lib/utils";

type CardDeContagemProps = {
  href: string;
  titulo: string;
  quantidade: number;
};

export function CardDeContagem({ href, titulo, quantidade }: CardDeContagemProps) {
  return (
    <Link
      href={href}
      className={cn(CARTAO_CLICAVEL, "flex h-full min-h-11 items-center justify-between gap-3")}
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
