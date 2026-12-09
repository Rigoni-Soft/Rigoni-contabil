import Link from "next/link";

import { Caixa, Linha } from "@/presentation/components/atoms/caixa.component";
import { SetaDeAcao } from "@/presentation/components/atoms/seta-de-acao.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { cn } from "@/presentation/lib/utils";

const SELO = "rounded-full border px-2 py-0.5 font-medium";

export type LinhaDeSetorProps = {
  href: string;
  nome: string;
  ativo: boolean;
  recepcao: boolean;
  apoio: string;
};

export function LinhaDeSetor({ href, nome, ativo, recepcao, apoio }: LinhaDeSetorProps) {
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
          <Texto
            variante="destaque"
            className={cn("break-words", !ativo && "text-muted-foreground")}
          >
            {nome}
          </Texto>
          <Texto variante="apoio" className="[overflow-wrap:anywhere]">
            {apoio}
          </Texto>
        </Caixa>
        <Linha como="span" espaco={2} alinhar="centro" className="shrink-0">
          {recepcao && (
            <Texto variante="nota" como="span" className={cn(SELO, "border-primary text-primary")}>
              Recepção
            </Texto>
          )}
          <Texto
            variante="nota"
            como="span"
            className={cn(SELO, ativo ? "border-border text-foreground" : "border-border bg-muted")}
          >
            {ativo ? "Ativo" : "Inativo"}
          </Texto>
          <Texto variante="apoio" como="span">
            Ver setor
            <SetaDeAcao />
          </Texto>
        </Linha>
      </Linha>
    </Caixa>
  );
}
