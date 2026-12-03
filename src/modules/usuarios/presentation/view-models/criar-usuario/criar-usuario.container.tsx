"use client";

import { FalhaDeCarga } from "@/presentation/components/molecules/falha-de-carga.component";
import { CriarUsuarioForm } from "@/presentation/components/organisms/criar-usuario-form.component";

import { useCriarUsuario, type CriarUsuarioContainerProps } from "./use-criar-usuario.hook";

export function CriarUsuarioContainer(props: CriarUsuarioContainerProps) {
  const formulario = useCriarUsuario(props);
  if (props.setoresDisponiveis.length === 0) {
    return (
      <FalhaDeCarga
        texto="Não foi possível carregar os Setores. Tente novamente."
        tentarNovamenteHref="/admin/usuarios/novo"
      />
    );
  }
  return <CriarUsuarioForm {...formulario} />;
}
