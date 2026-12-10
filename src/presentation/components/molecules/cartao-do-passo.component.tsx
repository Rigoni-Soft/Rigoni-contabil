import { Grade, Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { NotaDeObrigatorio } from "@/presentation/components/atoms/nota-de-obrigatorio.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { MOLDURA_DO_CARTAO } from "@/presentation/lib/moldura-do-cartao";

type CartaoDoPassoProps = {
  titulo: string;
  apoio?: string;
  colunas?: boolean;
  acao?: React.ReactNode;
  children: React.ReactNode;
};

export function CartaoDoPasso({
  titulo,
  apoio,
  colunas = true,
  acao,
  children,
}: CartaoDoPassoProps) {
  return (
    <Pilha espaco="formulario" className={MOLDURA_DO_CARTAO}>
      <NotaDeObrigatorio />
      <Pilha espaco={1}>
        <Linha alinhar="centro" justificar="entre" espaco={4}>
          <Texto como="h2" variante="subtela">
            {titulo}
          </Texto>
          {acao}
        </Linha>
        {apoio && <Texto variante="apoio">{apoio}</Texto>}
      </Pilha>
      {colunas ? (
        <Grade colunas="1>2>4" className="gap-4">
          {children}
        </Grade>
      ) : (
        children
      )}
    </Pilha>
  );
}
