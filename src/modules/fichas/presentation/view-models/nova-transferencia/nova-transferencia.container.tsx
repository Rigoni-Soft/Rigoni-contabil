"use client";

import { NovaTransferencia } from "@/presentation/components/organisms/nova-transferencia.component";

import { useNovaTransferencia } from "./use-nova-transferencia.hook";

export function NovaTransferenciaContainer() {
  return <NovaTransferencia {...useNovaTransferencia()} />;
}
