import { Grade, Pilha } from "@/presentation/components/atoms/caixa.component";
import { NotaDeObrigatorio } from "@/presentation/components/atoms/nota-de-obrigatorio.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { MOLDURA_DO_CARTAO } from "@/presentation/lib/moldura-do-cartao";

type CartaoDoPassoProps = {
  titulo: string;
  apoio?: string;
  colunas?: boolean;
  children: React.ReactNode;
};

export function CartaoDoPasso({ titulo, apoio, colunas = true, children }: CartaoDoPassoProps) {
  return (
    <Pilha espaco="formulario" className={MOLDURA_DO_CARTAO}>
      <NotaDeObrigatorio />
      <Pilha espaco={1}>
        <Texto como="h2" variante="subtela">
          {titulo}
        </Texto>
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
