"use server";

import { z } from "zod";

import { makeBuscarAtores, makeListarRegistros } from "@/main/auditoria.factory";
import type { AtoresEncontradosDto } from "@/modules/auditoria/application/dtos/ator-encontrado.dto";
import type { RegistroDoFeedDto } from "@/modules/auditoria/application/dtos/registro-acao.dto";
import {
  buscarAtoresSchema,
  filtroFeedSchema,
} from "@/modules/auditoria/presentation/view-models/feed/feed.schema";
import type { ActionResult } from "@/shared/dtos/action-result.dto";
import { toActionResult } from "@/shared/kernel/to-action-result";

export async function buscarAtoresAction(
  input: unknown,
): Promise<ActionResult<AtoresEncontradosDto>> {
  const parsed = buscarAtoresSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Termo inválido.",
        fields: z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
      },
    };
  }

  const buscarAtores = await makeBuscarAtores();
  return toActionResult(await buscarAtores.execute(parsed.data.termo));
}

export async function listarRegistrosAction(
  input: unknown,
): Promise<ActionResult<RegistroDoFeedDto[]>> {
  const parsed = filtroFeedSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Filtro inválido.",
        fields: z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
      },
    };
  }

  const listarRegistros = await makeListarRegistros();
  return toActionResult(await listarRegistros.execute(parsed.data));
}
