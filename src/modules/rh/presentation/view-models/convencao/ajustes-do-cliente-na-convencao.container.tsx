"use client";

import { AjustesDoClienteNaConvencao } from "@/presentation/components/organisms/ajustes-do-cliente-na-convencao.component";

import {
  useAjustesDoClienteNaConvencao,
  type Props,
} from "./use-ajustes-do-cliente-na-convencao.hook";

export function AjustesDoClienteNaConvencaoContainer(props: Props) {
  return <AjustesDoClienteNaConvencao {...useAjustesDoClienteNaConvencao(props)} />;
}
