"use client";

import { FeriadosAdmin } from "@/presentation/components/organisms/feriados-admin.component";

import { useFeriados, type FeriadosContainerProps } from "./use-feriados.hook";

export function FeriadosContainer(props: FeriadosContainerProps) {
  return <FeriadosAdmin {...useFeriados(props)} />;
}
