"use client";

import { DadosDoClienteForm } from "@/presentation/components/organisms/dados-do-cliente-form.component";

import { useDadosDoCliente, type DadosIniciaisDoCliente } from "./use-dados-do-cliente.hook";

type Props = {
  dados: DadosIniciaisDoCliente;
  aoMudarPendencia?: (pendente: boolean) => void;
};

export function DadosDoClienteContainer({ dados, aoMudarPendencia }: Props) {
  return <DadosDoClienteForm {...useDadosDoCliente(dados, aoMudarPendencia)} />;
}
