"use client";

import { EnvioDeConvencao } from "@/presentation/components/organisms/envio-de-convencao.component";

import { useEnvioDeConvencao, type Props } from "./use-envio-de-convencao.hook";

export function EnvioDeConvencaoContainer(props: Props) {
  return <EnvioDeConvencao {...useEnvioDeConvencao(props)} />;
}
