"use client";

import { FormularioDeProvidencias } from "@/presentation/components/organisms/formulario-de-providencias.component";

import { useProvidenciar, type EntradaDoProvidenciar } from "./use-providenciar.hook";

export function ProvidenciarContainer(entrada: EntradaDoProvidenciar) {
  return <FormularioDeProvidencias {...useProvidenciar(entrada).formulario} />;
}
