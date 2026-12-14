import "server-only";

import { makeObterAcoesDaNovaFicha, makeObterFicha } from "@/main/fichas.factory";

export async function carregarAcoesDaNovaFicha() {
  const obter = await makeObterAcoesDaNovaFicha();
  return obter.execute();
}

export async function carregarFicha(fichaId: string) {
  const obter = await makeObterFicha();
  return obter.execute(fichaId);
}
