import Link from "next/link";

import { Caixa, Linha } from "@/presentation/components/atoms/caixa.component";
import { SetaDeAcao } from "@/presentation/components/atoms/seta-de-acao.component";
import { Texto } from "@/presentation/components/atoms/texto.component";

const SELO = "rounded-full border border-border px-2 py-0.5 font-medium text-foreground";

export type LinhaDeFichaProps = {
  href: string;
  nome: string;
  tipo: string;
  estado: string;
  atualizadaEm: string;
};

export function LinhaDeFicha({ href, nome, tipo, estado, atualizadaEm }: LinhaDeFichaProps) {
  return (
    <Caixa como="li">
      <Linha
        como={Link}
        href={href}
        alinhar="centro"
        justificar="entre"
        espaco={3}
        quebra
        className="px-4 py-3 hover:bg-accent/50 focus-visible:-outline-offset-2"
      >
        <Caixa className="min-w-0 flex-1 basis-56">
          <Texto variante="destaque" className="break-words">
            {nome}
          </Texto>
          <Texto variante="apoio" className="[overflow-wrap:anywhere]">
            {tipo} · atualizada em {atualizadaEm}
          </Texto>
        </Caixa>
        <Linha como="span" espaco={2} alinhar="centro" className="shrink-0">
          <Texto variante="nota" como="span" className={SELO}>
            {estado}
          </Texto>
          <Texto variante="apoio" como="span">
            Abrir
            <SetaDeAcao />
          </Texto>
        </Linha>
      </Linha>
    </Caixa>
  );
}
