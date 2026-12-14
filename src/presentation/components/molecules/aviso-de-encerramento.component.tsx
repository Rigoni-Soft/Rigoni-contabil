import { Pilha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { MOLDURA_DO_CARTAO } from "@/presentation/lib/moldura-do-cartao";

type AvisoDeEncerramentoProps = {
  titulo: string;
  texto: string;
  role?: "status";
  ref?: React.Ref<HTMLElement>;
};

export function AvisoDeEncerramento({ titulo, texto, role, ref }: AvisoDeEncerramentoProps) {
  return (
    <Pilha espaco={2} className={MOLDURA_DO_CARTAO} role={role}>
      <Texto como="h2" variante="subtela" ref={ref} tabIndex={-1} className="rounded-sm">
        {titulo}
      </Texto>
      <Texto variante="corpo">{texto}</Texto>
    </Pilha>
  );
}
