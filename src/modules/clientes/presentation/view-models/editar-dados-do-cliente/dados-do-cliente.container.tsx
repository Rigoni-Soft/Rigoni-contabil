"use client";

import { DadosDoClienteForm } from "@/presentation/components/organisms/dados-do-cliente-form.component";

import { useDadosDoCliente, type DadosIniciaisDoCliente } from "./use-dados-do-cliente.hook";

type Props = {
  dados: DadosIniciaisDoCliente;
  aoMudarPendencia?: (pendente: boolean) => void;
  somenteLeitura?: boolean;
};

export function DadosDoClienteContainer({ dados, aoMudarPendencia, somenteLeitura }: Props) {
  return (
    <DadosDoClienteForm
      {...useDadosDoCliente(dados, aoMudarPendencia)}
      somenteLeitura={somenteLeitura}
    />
  );
}
