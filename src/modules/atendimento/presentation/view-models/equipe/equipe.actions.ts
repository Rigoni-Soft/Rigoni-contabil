"use server";

import { z } from "zod";

import { makeListarAtendimentosDaEquipe } from "@/main/atendimento.factory";
import type { AtendimentoDaEquipeVisto } from "@/modules/atendimento/application/ports/in/listar-atendimentos-da-equipe.provider";
import type { ActionResult } from "@/shared/dtos/action-result.dto";
import { SLUG_DE_SETOR } from "@/shared/kernel/setores";
import { toActionResult } from "@/shared/kernel/to-action-result";

export async function listarAtendimentosDaEquipeAction(
  setor: unknown,
): Promise<ActionResult<AtendimentoDaEquipeVisto[]>> {
  const parsed = z.string().regex(SLUG_DE_SETOR, "Setor inválido").safeParse(setor);
  if (!parsed.success) {
    return { ok: false, error: { code: "VALIDATION_ERROR", message: "Setor inválido." } };
  }
  const listar = await makeListarAtendimentosDaEquipe();
  return toActionResult(await listar.execute({ setor: parsed.data }));
}
