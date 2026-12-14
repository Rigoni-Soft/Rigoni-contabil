import { Copy, Link2, Trash2 } from "lucide-react";

import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { type AcaoOcupavel } from "@/presentation/components/atoms/botao-ocupado.component";
import { Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { Etiqueta } from "@/presentation/components/atoms/etiqueta.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { Button } from "@/presentation/components/ui/button";

export type LinkDoProspectProps = {
  carregando: boolean;
  situacao?: { rotulo?: string; detalhe: string };
  link?: {
    url: string;
    aviso?: string;
    aoCopiar: () => void;
  };
  erro?: string;
  gerar?: AcaoOcupavel;
  revogar?: AcaoOcupavel;
};

export function LinkDoProspect({
  carregando,
  situacao,
  link,
  erro,
  gerar,
  revogar,
}: LinkDoProspectProps) {
  const acao = revogar ?? gerar;
  const ocupado = carregando || !acao || acao.ocupado;
  const rotulo = revogar
    ? revogar.ocupado
      ? "Revogando…"
      : "Revogar link"
    : gerar?.ocupado
      ? "Gerando…"
      : "Link de formulário";
  return (
    <Pilha espaco="campo" className="min-w-0 items-end">
      <Linha espaco={2} alinhar="inicio" justificar="fim" quebra>
        <Linha espaco={2} alinhar="centro" justificar="fim" quebra className="min-h-9 min-w-0">
          {link && (
            <>
              <Texto variante="nota" role="status">
                {link.aviso}
              </Texto>
              <Button
                type="button"
                variant="link"
                aria-label={`Copiar link ${link.url}`}
                title="Copiar link"
                onClick={link.aoCopiar}
                className="max-w-64 min-w-0 justify-start px-0"
              >
                <Texto como="span" variante="apoio" className="truncate text-primary">
                  {link.url}
                </Texto>
                <Copy aria-hidden="true" />
              </Button>
            </>
          )}
          {situacao?.rotulo && <Etiqueta>{situacao.rotulo}</Etiqueta>}
        </Linha>
        <Pilha espaco="campo" className="items-end">
          <Button
            type="button"
            variant="ghost"
            aria-disabled={ocupado || undefined}
            aria-busy={acao?.ocupado || undefined}
            onClick={ocupado ? undefined : acao.aoAcionar}
            className={revogar && "text-destructive hover:text-destructive"}
          >
            {revogar ? <Trash2 aria-hidden="true" /> : <Link2 aria-hidden="true" />}
            {rotulo}
          </Button>
          {situacao && <Texto variante="nota">{situacao.detalhe}</Texto>}
        </Pilha>
      </Linha>
      {erro && <AvisoDeStatus tipo="erro" legivel texto={erro} />}
    </Pilha>
  );
}
