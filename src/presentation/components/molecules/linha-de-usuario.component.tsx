import Link from "next/link";
import { AlertTriangle } from "lucide-react";

import { Caixa } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { cn } from "@/presentation/lib/utils";

type LinhaDeUsuarioProps = {
  nome: string;
  resumo: string;
  href?: string;
  desativado?: boolean;
  desativacaoPendente?: boolean;
};

const MOLDURA = "flex flex-wrap items-center justify-between gap-3 px-4 py-3";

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
      {desativado && (
        <Texto
          variante="nota"
          como="span"
          className="shrink-0 rounded-full border border-border bg-muted px-2 py-0.5 font-medium"
        >
          Desativado
        </Texto>
      )}
    </>
  );

  return (
    <Caixa como="li">
      {href ? (
        <Link
          href={href}
          className={cn(MOLDURA, "hover:bg-accent/50 focus-visible:-outline-offset-2")}
        >
          {conteudo}
        </Link>
      ) : (
        <Caixa className={MOLDURA}>{conteudo}</Caixa>
      )}
    </Caixa>
  );
}
