"use client";

import { DesativarUsuario } from "@/presentation/components/organisms/desativar-usuario.component";

import { useDesativarUsuario } from "./use-desativar-usuario.hook";

export function DesativarUsuarioContainer({
  usuarioId,
  nome,
  ehLider,
  desativacaoPendente,
}: {
  usuarioId: string;
  nome: string;
  ehLider: boolean;
  desativacaoPendente: boolean;
}) {
  return (
    <DesativarUsuario
      nome={nome}
      ehLider={ehLider}
      desativacaoPendente={desativacaoPendente}
      {...useDesativarUsuario(usuarioId, nome)}
    />
  );
}
