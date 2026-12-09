import Link from "next/link";
import { AlertTriangle } from "lucide-react";

import { Caixa, Linha } from "@/presentation/components/atoms/caixa.component";
import { SetaDeAcao } from "@/presentation/components/atoms/seta-de-acao.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { cn } from "@/presentation/lib/utils";

type LinhaDeUsuarioProps = {
  nome: string;
  resumo: string;
  href?: string;
  desativado?: boolean;
  desativacaoPendente?: boolean;
};

const MOLDURA = "px-4 py-3";

export function LinhaDeUsuario({
  nome,
  resumo,
  href,
  desativado,
  desativacaoPendente,
}: LinhaDeUsuarioProps) {
  const conteudo = (
    <>
      <Caixa className="min-w-0 flex-1 basis-56">
        <Texto
          variante="destaque"
          className={cn("[overflow-wrap:anywhere]", desativado && "text-muted-foreground")}
        >
          {nome}
        </Texto>
        <Texto variante="apoio" className="[overflow-wrap:anywhere]">
          {resumo}
        </Texto>
        {desativacaoPendente && (
          <Texto variante="alerta" className="flex items-start gap-1">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            Desativado: conclusão pendente (bloqueio da conta ou foto ainda guardada).
          </Texto>
        )}
      </Caixa>
      <Linha como="span" espaco={2} alinhar="centro" className="shrink-0">
        {desativado && (
          <Texto
            variante="nota"
            como="span"
            className="rounded-full border border-border bg-muted px-2 py-0.5 font-medium"
          >
            Desativado
          </Texto>
        )}
        {href && (
          <Texto variante="apoio" como="span">
            Ver pessoa
            <SetaDeAcao />
          </Texto>
        )}
      </Linha>
    </>
  );

  return (
    <Caixa como="li">
      {href ? (
        <Linha
          como={Link}
          href={href}
          alinhar="centro"
          justificar="entre"
          espaco={3}
          quebra
          className={cn(MOLDURA, "hover:bg-accent/50 focus-visible:-outline-offset-2")}
        >
          {conteudo}
        </Linha>
      ) : (
        <Linha alinhar="centro" justificar="entre" espaco={3} quebra className={MOLDURA}>
          {conteudo}
        </Linha>
      )}
    </Caixa>
  );
}
