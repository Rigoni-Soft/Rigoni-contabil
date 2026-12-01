"use client";

import { ServicosDoAcompanhamento } from "@/presentation/components/organisms/servicos-do-acompanhamento.component";

import { useServicosDoAcompanhamento, type Props } from "./use-servicos-do-acompanhamento.hook";

export function ServicosDoAcompanhamentoContainer(props: Props) {
  return <ServicosDoAcompanhamento {...useServicosDoAcompanhamento(props)} />;
}
