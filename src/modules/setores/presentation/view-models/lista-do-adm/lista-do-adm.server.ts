import "server-only";

import { makeListarSetoresDoAdm } from "@/main/setores.factory";

export async function carregarSetoresDoAdm() {
  const listar = await makeListarSetoresDoAdm();
  return listar.execute();
}
