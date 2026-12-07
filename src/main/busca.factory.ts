import "server-only";

import type { BuscarPort } from "@/modules/busca/application/ports/in/buscar.provider";
import { Buscar } from "@/modules/busca/application/use-cases/buscar.use-case";
import type { FonteDeBuscaPort } from "@/shared/kernel/busca";

export async function makeBuscar(): Promise<BuscarPort> {
  const fontes: FonteDeBuscaPort[] = [];
  return new Buscar(fontes);
}
