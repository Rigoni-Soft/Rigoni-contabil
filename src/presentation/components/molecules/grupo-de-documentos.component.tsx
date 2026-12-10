import type { ReactNode } from "react";

import { Caixa, Pilha } from "@/presentation/components/atoms/caixa.component";
import { ListaComDivisores } from "@/presentation/components/atoms/lista-com-divisores.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import {
  LinhaDeDocumento,
  type LinhaDoDocumento,
} from "@/presentation/components/molecules/linha-de-documento.component";

export type GrupoDeDocumentos = { titulo: string; linhas: LinhaDoDocumento[] };

type GrupoDeDocumentosProps = GrupoDeDocumentos & {
  aceitar: string;
  ocupado: boolean;
  children?: ReactNode;
};

export function GrupoDeDocumentos({
  titulo,
  linhas,
  aceitar,
  ocupado,
  children,
}: GrupoDeDocumentosProps) {
  return (
    <Pilha espaco={2}>
      <Texto como="h3" variante="destaque">
        {titulo}
      </Texto>
      {linhas.length > 0 && (
        <ListaComDivisores>
          {linhas.map((linha) => (
            <Caixa como="li" key={linha.chave}>
              <LinhaDeDocumento linha={linha} aceitar={aceitar} ocupado={ocupado} />
            </Caixa>
          ))}
        </ListaComDivisores>
      )}
      {children}
    </Pilha>
  );
}
