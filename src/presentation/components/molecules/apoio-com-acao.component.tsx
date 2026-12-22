import type { ReactNode } from "react";

import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { BotaoNeutro } from "@/presentation/components/atoms/botoes-de-acao.component";
import { Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";

type ApoioComAcaoProps = {
  children: ReactNode;
  rotuloDaAcao: string;
  ocupada: boolean;
  rotuloOcupado?: string;
  erro?: string;
  aoAcionar: () => void;
};

export function ApoioComAcao({
  children,
  rotuloDaAcao,
  ocupada,
  rotuloOcupado = "Abrindo…",
  erro,
  aoAcionar,
}: ApoioComAcaoProps) {
  return (
    <Pilha espaco={2}>
      <Linha espaco={3} quebra alinhar="centro" justificar="entre">
        <Texto variante="apoio" className="min-w-0 flex-1 basis-56">
          {children}
        </Texto>
        <BotaoNeutro
          className="ml-auto w-fit"
          rotulo={rotuloDaAcao}
          rotuloOcupado={rotuloOcupado}
          ocupado={ocupada}
          onClick={aoAcionar}
        />
      </Linha>
      {erro && <AvisoDeStatus tipo="erro" legivel texto={erro} />}
    </Pilha>
  );
}
