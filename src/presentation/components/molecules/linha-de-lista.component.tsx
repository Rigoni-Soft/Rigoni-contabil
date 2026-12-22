import type { ReactNode } from "react";
import Link from "next/link";

import { Caixa, Linha } from "@/presentation/components/atoms/caixa.component";
import { SetaDeAcao } from "@/presentation/components/atoms/seta-de-acao.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { cn } from "@/presentation/lib/utils";

export const SELO_DE_LINHA = "rounded-full border px-2 py-0.5 font-medium";

type LinhaDeListaBase = {
  nome: string;
  apoio: string;
  esmaecida?: boolean;
  selos: ReactNode;
};

export type LinhaDeListaProps = LinhaDeListaBase &
  (
    | { href: string; acao: string; acoes?: never; nota?: never }
    | { acoes: ReactNode; nota?: ReactNode; href?: never; acao?: never }
  );

export function LinhaDeLista({
  nome,
  apoio,
  esmaecida = false,
  selos,
  href,
  acao,
  acoes,
  nota,
}: LinhaDeListaProps) {
  const identificacao = (
    <Caixa className="min-w-0 flex-1 basis-56">
      <Texto
        variante="destaque"
        className={cn("break-words", esmaecida && "text-muted-foreground")}
      >
        {nome}
      </Texto>
      <Texto variante="apoio" className="[overflow-wrap:anywhere]">
        {apoio}
      </Texto>
      {nota}
    </Caixa>
  );
  if (href === undefined) {
    return (
      <Caixa como="li">
        <Linha alinhar="centro" justificar="entre" espaco={3} quebra className="px-4 py-3">
          {identificacao}
          <Linha espaco={2} alinhar="centro" quebra>
            {selos}
            {acoes}
          </Linha>
        </Linha>
      </Caixa>
    );
  }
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
        {identificacao}
        <Linha como="span" espaco={2} alinhar="centro" className="shrink-0">
          {selos}
          <Texto variante="apoio" como="span">
            {acao}
            <SetaDeAcao />
          </Texto>
        </Linha>
      </Linha>
    </Caixa>
  );
}
