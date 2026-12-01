"use client";

import { LeituraDeCartao } from "@/presentation/components/organisms/leitura-de-cartao.component";

import { useLeituraDeCartao, type Props } from "./use-leitura-de-cartao.hook";

export function LeituraDeCartaoContainer(props: Props) {
  return <LeituraDeCartao {...useLeituraDeCartao(props)} />;
}
