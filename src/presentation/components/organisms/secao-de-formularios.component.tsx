import { ArrowRight } from "lucide-react";

import { Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { LinkDeAcao } from "@/presentation/components/atoms/link-de-acao.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { FalhaDeCarga } from "@/presentation/components/molecules/falha-de-carga.component";
import { FilasDeFichas } from "@/presentation/components/organisms/filas-de-fichas.component";

type SecaoDeFormulariosProps = {
  filas: React.ComponentProps<typeof FilasDeFichas>["filas"] | null;
  href: string;
  tentarNovamenteHref: string;
};

export function SecaoDeFormularios({ filas, href, tentarNovamenteHref }: SecaoDeFormulariosProps) {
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
        <FalhaDeCarga
          texto="Não foi possível carregar os formulários."
          tentarNovamenteHref={tentarNovamenteHref}
        />
      )}
    </Pilha>
  );
}
