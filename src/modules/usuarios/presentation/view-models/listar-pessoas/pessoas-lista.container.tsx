"use client";

import { PessoasLista } from "@/presentation/components/organisms/pessoas-lista.component";
import type { PessoaListadaDto } from "@/modules/usuarios/application/dtos/usuario.dto";

import { usePessoasLista } from "./use-pessoas-lista.hook";

export function PessoasListaContainer({
  iniciais,
  rotulosDeSetor,
}: {
  iniciais: PessoaListadaDto[];
  rotulosDeSetor: Record<string, string>;
}) {
  return <PessoasLista rotulosDeSetor={rotulosDeSetor} {...usePessoasLista(iniciais)} />;
}
