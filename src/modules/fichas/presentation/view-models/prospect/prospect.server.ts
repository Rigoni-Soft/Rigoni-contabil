import "server-only";

import { abrirLinkDoProspectAction } from "./prospect.actions";

export async function carregarLinkDoProspect(token: string) {
  return abrirLinkDoProspectAction({ token });
}
