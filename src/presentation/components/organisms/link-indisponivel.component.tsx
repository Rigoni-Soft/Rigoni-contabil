import { Pilha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { MOLDURA_DO_CARTAO } from "@/presentation/lib/moldura-do-cartao";

export function LinkIndisponivel({
  falhou = false,
  ref,
}: {
  falhou?: boolean;
  ref?: React.Ref<HTMLElement>;
}) {
  return (
    <Pilha espaco={2} className={MOLDURA_DO_CARTAO}>
      <Texto como="h2" variante="subtela" ref={ref} tabIndex={-1} className="rounded-sm">
        {falhou ? "Não foi possível abrir a ficha" : "Este link não está mais disponível"}
      </Texto>
      <Texto variante="corpo">
        {falhou
          ? "Atualize a página em alguns instantes."
          : "Peça um novo link ao escritório, pelo mesmo canal em que recebeu este."}
      </Texto>
    </Pilha>
  );
}
