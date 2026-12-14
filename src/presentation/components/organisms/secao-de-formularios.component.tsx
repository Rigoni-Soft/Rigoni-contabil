import { ArrowRight } from "lucide-react";

import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { LinkDeAcao } from "@/presentation/components/atoms/link-de-acao.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { FilasDeFichas } from "@/presentation/components/organisms/filas-de-fichas.component";

type SecaoDeFormulariosProps = {
  filas: React.ComponentProps<typeof FilasDeFichas>["filas"] | null;
  href: string;
};

export function SecaoDeFormularios({ filas, href }: SecaoDeFormulariosProps) {
  return (
    <Pilha espaco={3} como="section" aria-labelledby="secao-de-formularios">
      <Linha alinhar="centro" justificar="entre" espaco={4} quebra>
        <Texto como="h2" variante="subtela" id="secao-de-formularios">
          Formulários
        </Texto>
        <LinkDeAcao href={href} variant="ghost" size="sm">
          Abrir formulários
          <ArrowRight aria-hidden="true" />
        </LinkDeAcao>
      </Linha>
      {filas ? (
        <FilasDeFichas filas={filas} />
      ) : (
        <AvisoDeStatus tipo="erro" legivel texto="Não foi possível carregar os Formulários." />
      )}
    </Pilha>
  );
}
