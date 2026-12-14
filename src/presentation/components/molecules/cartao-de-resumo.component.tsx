import Link from "next/link";

import { AnelDeProgresso } from "@/presentation/components/atoms/anel-de-progresso.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { corDeStatus } from "@/presentation/lib/cor-de-status";
import { CARTAO_CLICAVEL, MOLDURA_DO_CARTAO } from "@/presentation/lib/moldura-do-cartao";
import { cn } from "@/presentation/lib/utils";

type CartaoDeResumoProps = {
  href: string;
  titulo: string;
  cor: string;
  quantidade: number;
  totalClientes: number;
};

export function CartaoDeResumo({
  href,
  titulo,
  cor,
  quantidade,
  totalClientes,
}: CartaoDeResumoProps) {
  return (
    <Link
      href={href}
      className={cn(
        MOLDURA_DO_CARTAO,
        CARTAO_CLICAVEL,
        "flex h-full flex-col items-center gap-3 p-4 text-center",
      )}
    >
      <AnelDeProgresso
        quantidade={quantidade}
        total={totalClientes}
        classe={corDeStatus(cor).traco}
      />
      <Texto variante="corpo" className="font-semibold">
        {titulo}
        <Texto variante="somenteLeitor" como="span">
          {" "}
          — {quantidade} de {totalClientes} {totalClientes === 1 ? "cliente" : "clientes"}
        </Texto>
      </Texto>
    </Link>
  );
}
