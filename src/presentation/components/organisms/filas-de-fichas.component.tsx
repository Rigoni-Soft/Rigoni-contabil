import { Caixa, Grade, Pilha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { CardDeContagem } from "@/presentation/components/molecules/card-de-contagem.component";

type FilaDeFichas = {
  id: string;
  titulo: string;
  quantidade: number;
  href: string;
};

export function FilasDeFichas({
  filas,
  rotulo = "Filas de formulários",
}: {
  filas: FilaDeFichas[];
  rotulo?: string;
}) {
  if (filas.length === 0)
    return <Texto variante="apoio">Nenhuma fila de formulários para você.</Texto>;
  return (
    <Pilha espaco={2} como="nav" aria-label={rotulo}>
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
