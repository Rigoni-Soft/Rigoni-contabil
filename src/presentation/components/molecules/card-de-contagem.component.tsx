import Link from "next/link";

import { Texto } from "@/presentation/components/atoms/texto.component";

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
      className="flex h-full min-h-11 items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 shadow-sm transition-colors hover:border-ring hover:bg-accent/50 aria-[current=page]:border-ring aria-[current=page]:bg-accent"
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
