"use client";

import { CriarUsuarioForm } from "@/presentation/components/organisms/criar-usuario-form.component";

import { useCriarUsuario, type CriarUsuarioContainerProps } from "./use-criar-usuario.hook";

export function CriarUsuarioContainer(props: CriarUsuarioContainerProps) {
  return <CriarUsuarioForm {...useCriarUsuario(props)} />;
}
