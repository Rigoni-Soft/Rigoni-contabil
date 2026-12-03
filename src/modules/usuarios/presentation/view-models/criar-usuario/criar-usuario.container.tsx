"use client";

import { CriarUsuarioForm } from "@/presentation/components/organisms/criar-usuario-form.component";

import { useCriarUsuario, type CriarUsuarioContainerProps } from "./use-criar-usuario.hook";

export function CriarUsuarioContainer(props: CriarUsuarioContainerProps) {
  const formulario = useCriarUsuario(props);
  return <CriarUsuarioForm {...formulario} />;
}
