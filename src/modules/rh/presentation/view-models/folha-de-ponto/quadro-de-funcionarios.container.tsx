"use client";

import { QuadroDeFuncionarios } from "@/presentation/components/organisms/quadro-de-funcionarios.component";
import type { FolhaDePontoDto } from "@/modules/rh/application/dtos/folha-de-ponto.dto";

import { useQuadroDeFuncionarios } from "./use-quadro-de-funcionarios.hook";

type Props = { folha: FolhaDePontoDto };

export function QuadroDeFuncionariosContainer({ folha }: Props) {
  return <QuadroDeFuncionarios {...useQuadroDeFuncionarios(folha)} />;
}
