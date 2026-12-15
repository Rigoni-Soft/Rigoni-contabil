import { Pilha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { DadosEmLista } from "@/presentation/components/molecules/dados-em-lista.component";

type OrigemDoClienteProps = {
  linhas: Array<{ rotulo: string; valor: string }>;
};

export function OrigemDoCliente({ linhas }: OrigemDoClienteProps) {
  return (
    <Pilha espaco={3}>
      <Texto como="h2" variante="subtela">
        Origem do Cliente
      </Texto>
      <DadosEmLista dados={linhas} />
    </Pilha>
  );
}
