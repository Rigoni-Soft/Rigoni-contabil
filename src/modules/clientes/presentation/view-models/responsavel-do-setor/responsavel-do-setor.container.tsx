"use client";

import { ResponsavelDoSetor } from "@/presentation/components/organisms/responsavel-do-setor.component";

import { useResponsavelDoSetor, type Props } from "./use-responsavel-do-setor.hook";

export function ResponsavelDoSetorContainer(props: Props) {
  return <ResponsavelDoSetor {...useResponsavelDoSetor(props)} />;
}
