import { Caixa, Grade, Pilha } from "@/presentation/components/atoms/caixa.component";
import { CardDeContagem } from "@/presentation/components/molecules/card-de-contagem.component";

type FilaDeFichas = {
  id: string;
  titulo: string;
  quantidade: number;
  href: string;
};

export function FilasDeFichas({ filas }: { filas: FilaDeFichas[] }) {
  if (filas.length === 0) return null;
  return (
    <Pilha espaco={2} como="nav" aria-label="Filas de formulários">
      <Grade colunas="1>2>4" como="ul" className="gap-3">
        {filas.map(({ id, ...fila }) => (
          <Caixa como="li" key={id}>
            <CardDeContagem {...fila} />
          </Caixa>
        ))}
      </Grade>
    </Pilha>
  );
}
