import "server-only";

import { makeListarFichas } from "@/main/fichas.factory";

export async function carregarFichas() {
  const listar = await makeListarFichas();
  return listar.execute({});
}
