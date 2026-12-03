"use server";

import { makeListarSetoresDoAdm } from "@/main/setores.factory";
import type { SetorDoAdmDto } from "@/modules/setores/application/ports/in/listar-setores-do-adm.provider";
import type { ActionResult } from "@/shared/dtos/action-result.dto";
import { toActionResult } from "@/shared/kernel/to-action-result";

export async function listarSetoresDoAdmAction(): Promise<ActionResult<SetorDoAdmDto[]>> {
  const listarSetoresDoAdm = await makeListarSetoresDoAdm();
  return toActionResult(await listarSetoresDoAdm.execute());
}
