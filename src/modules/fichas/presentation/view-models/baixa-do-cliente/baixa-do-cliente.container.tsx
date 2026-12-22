"use client";

import { AberturaDeBaixa } from "@/presentation/components/organisms/abertura-de-baixa.component";
import { ReativacaoDoCliente } from "@/presentation/components/organisms/reativacao-do-cliente.component";

import { useAberturaDeBaixa, useReativacaoDoCliente } from "./use-baixa-do-cliente.hook";

type BaixaDoClienteContainerProps = {
  clienteId: string;
  situacao: "sem_baixa" | "agendada" | "baixada";
  /** Fim da responsabilidade por extenso (dd/mm/aaaa), quando há baixa. */
  dataDeFim?: string;
};

export function BaixaDoClienteContainer({
  clienteId,
  situacao,
  dataDeFim,
}: BaixaDoClienteContainerProps) {
  const abertura = useAberturaDeBaixa(clienteId);
  const reativacao = useReativacaoDoCliente(clienteId);
  if (situacao === "sem_baixa") return <AberturaDeBaixa {...abertura} />;
  return <ReativacaoDoCliente situacao={situacao} dataDeFim={dataDeFim ?? ""} {...reativacao} />;
}
