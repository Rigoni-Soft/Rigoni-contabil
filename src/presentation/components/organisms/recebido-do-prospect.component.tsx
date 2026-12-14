import { Pilha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { MOLDURA_DO_CARTAO } from "@/presentation/lib/moldura-do-cartao";

export function RecebidoDoProspect({ ref }: { ref?: React.Ref<HTMLElement> }) {
  return (
    <Pilha espaco={2} className={MOLDURA_DO_CARTAO} role="status">
      <Texto como="h2" variante="subtela" ref={ref} tabIndex={-1} className="rounded-sm">
        Recebido
      </Texto>
      <Texto variante="corpo">
        A sua ficha chegou ao escritório. Vamos conferir os dados e falar com você pelo contato que
        informou. Pode fechar esta página.
      </Texto>
    </Pilha>
  );
}
