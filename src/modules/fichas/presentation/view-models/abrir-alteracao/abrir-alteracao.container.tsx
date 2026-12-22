"use client";

import { AvisoDeAbrirAlteracao } from "@/presentation/components/molecules/aviso-de-abrir-alteracao.component";

import { useAbrirAlteracao } from "./use-abrir-alteracao.hook";

export function AbrirAlteracaoContainer({ clienteId }: { clienteId: string }) {
  return <AvisoDeAbrirAlteracao {...useAbrirAlteracao(clienteId)} />;
}
