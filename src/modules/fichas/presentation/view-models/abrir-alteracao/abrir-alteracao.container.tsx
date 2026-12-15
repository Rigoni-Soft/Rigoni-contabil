"use client";

import { BotaoDeAbrirAlteracao } from "@/presentation/components/molecules/botao-de-abrir-alteracao.component";

import { useAbrirAlteracao } from "./use-abrir-alteracao.hook";

export function AbrirAlteracaoContainer({ clienteId }: { clienteId: string }) {
  return <BotaoDeAbrirAlteracao {...useAbrirAlteracao(clienteId)} />;
}
