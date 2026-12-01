"use client";

import { CartaoDePonto } from "@/presentation/components/organisms/cartao-de-ponto.component";
import type { FolhaDePontoDto } from "@/modules/rh/application/dtos/folha-de-ponto.dto";

import { LeituraDeAtestadoContainer } from "./leitura-de-atestado.container";
import { useCartaoDePonto } from "./use-cartao-de-ponto.hook";

type Props = { folha: FolhaDePontoDto };

export function CartaoDePontoContainer({ folha }: Props) {
  const modelo = useCartaoDePonto(folha);
  if (!modelo) return null;
  const { atestado, view } = modelo;
  return (
    <CartaoDePonto
      acaoDeAtestado={atestado ? <LeituraDeAtestadoContainer {...atestado} /> : undefined}
      {...view}
    />
  );
}
