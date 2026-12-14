import { Caixa, Grade, Pilha } from "@/presentation/components/atoms/caixa.component";
import { LinkDeAcao } from "@/presentation/components/atoms/link-de-acao.component";
import { CardDeContagem } from "@/presentation/components/molecules/card-de-contagem.component";

type FilaDeFichas = {
  id: string;
  titulo: string;
  quantidade: number;
  href: string;
  atual: boolean;
};

type FilasDeFichasProps = { filas: FilaDeFichas[]; hrefDeTodas?: string };

export function FilasDeFichas({ filas, hrefDeTodas }: FilasDeFichasProps) {
  if (filas.length === 0) return null;
  return (
    <Pilha espaco={2} como="nav" aria-label="Filas de Fichas">
      <Grade colunas="1>2>4" como="ul" className="gap-3">
        {filas.map(({ id, ...fila }) => (
          <Caixa como="li" key={id}>
            <CardDeContagem {...fila} />
          </Caixa>
        ))}
      </Grade>
      {hrefDeTodas && (
        <LinkDeAcao
          href={hrefDeTodas}
          variant="link"
          className="h-auto self-start p-0 pointer-coarse:py-3"
        >
          Ver todas as Fichas
        </LinkDeAcao>
      )}
    </Pilha>
  );
}
