import "server-only";

import {
  makeObterAcoesDaNovaFicha,
  makeObterFicha,
  makeObterLinkDaFicha,
} from "@/main/fichas.factory";

export async function carregarAcoesDaNovaFicha() {
  const obter = await makeObterAcoesDaNovaFicha();
  return obter.execute();
}

export async function carregarLinkDaFicha(fichaId: string) {
  const obter = await makeObterLinkDaFicha();
  const link = await obter.execute(fichaId);
  return link.ok ? link.value : undefined;
}

export async function carregarFicha(fichaId: string) {
  const obter = await makeObterFicha();
  return obter.execute(fichaId);
}
