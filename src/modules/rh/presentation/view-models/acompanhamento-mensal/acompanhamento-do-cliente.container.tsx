"use client";

import { AcompanhamentoDoClienteRh } from "@/presentation/components/organisms/acompanhamento-do-cliente-rh.component";

import { useAcompanhamentoDoCliente, type Props } from "./use-acompanhamento-do-cliente.hook";

export function AcompanhamentoDoClienteContainer(props: Props) {
  return <AcompanhamentoDoClienteRh {...useAcompanhamentoDoCliente(props)} />;
}
