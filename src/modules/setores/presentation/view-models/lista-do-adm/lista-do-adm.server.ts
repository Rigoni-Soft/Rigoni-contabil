import "server-only";

import { makeListarSetoresDoAdm } from "@/main/setores.factory";
import { ok } from "@/shared/kernel/result";

import { setoresDoAdm } from "./lista-do-adm.presenter";

export async function carregarSetoresDoAdm() {
  const listar = await makeListarSetoresDoAdm();
  const setores = await listar.execute();
  return setores.ok ? ok(setoresDoAdm(setores.value)) : setores;
}
