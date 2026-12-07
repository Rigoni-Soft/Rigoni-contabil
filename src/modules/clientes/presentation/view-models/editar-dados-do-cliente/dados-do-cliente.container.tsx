"use client";

import { DadosDoClienteForm } from "@/presentation/components/organisms/dados-do-cliente-form.component";

import { useDadosDoCliente, type DadosIniciaisDoCliente } from "./use-dados-do-cliente.hook";

export function DadosDoClienteContainer({ dados }: { dados: DadosIniciaisDoCliente }) {
  return <DadosDoClienteForm {...useDadosDoCliente(dados)} />;
}
