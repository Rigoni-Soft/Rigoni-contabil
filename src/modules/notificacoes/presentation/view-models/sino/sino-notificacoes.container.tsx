"use client";

import { useId } from "react";

import { SinoNotificacoes } from "@/presentation/components/organisms/sino-notificacoes.component";
import { useSinoNotificacoes } from "@/modules/notificacoes/presentation/view-models/sino/use-sino-notificacoes.hook";

export function SinoNotificacoesContainer({ usuarioId }: { usuarioId: string }) {
  const painelId = useId();
  return <SinoNotificacoes painelId={painelId} {...useSinoNotificacoes(painelId, usuarioId)} />;
}
