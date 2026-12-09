"use client";

import { PessoasLista } from "@/presentation/components/organisms/pessoas-lista.component";
import type { PessoaListadaDto } from "@/modules/usuarios/application/dtos/usuario.dto";

import { setoresParaOFiltro } from "./listar-pessoas.presenter";
import { usePessoasLista } from "./use-pessoas-lista.hook";

export function PessoasListaContainer({
  iniciais,
  rotulosDeSetor,
}: {
  iniciais: PessoaListadaDto[];
  rotulosDeSetor: Record<string, string>;
}) {
  return (
    <PessoasLista
      rotulosDeSetor={rotulosDeSetor}
      setores={setoresParaOFiltro(rotulosDeSetor)}
      {...usePessoasLista(iniciais)}
    />
  );
}
