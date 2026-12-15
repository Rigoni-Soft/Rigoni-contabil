import { Pilha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";

export type VersaoDeDocumento = {
  id: string;
  versao: number;
  nome: string;
  quando?: string;
  tamanho: string;
};

export function HistoricoDeVersoes({ versoes }: { versoes: VersaoDeDocumento[] }) {
  if (versoes.length === 0) return null;
  return (
    <Pilha espaco={1}>
      <Texto variante="nota">Versões anteriores</Texto>
      {versoes.map((versao) => (
        <Texto key={versao.id} variante="apoio" className="break-words tabular-nums">
          Versão {versao.versao}: {versao.nome} · {versao.tamanho}
          {versao.quando && ` · ${versao.quando}`}
        </Texto>
      ))}
    </Pilha>
  );
}
