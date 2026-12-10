import "server-only";

import { makeObterFicha } from "@/main/fichas.factory";

export async function carregarFicha(fichaId: string) {
  const obter = await makeObterFicha();
  return obter.execute(fichaId);
}
