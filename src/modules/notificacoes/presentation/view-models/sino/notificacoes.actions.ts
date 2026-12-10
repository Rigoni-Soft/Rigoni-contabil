"use server";

import { z } from "zod";

import {
  makeContarNotificacoesNaoVistas,
  makeListarNotificacoes,
  makeMarcarNotificacaoVista,
} from "@/main/notificacoes.factory";
import type { PaginaDeNotificacoes } from "@/modules/notificacoes/application/dtos/notificacao.dto";
import type { ActionResult } from "@/shared/dtos/action-result.dto";
import { toActionResult } from "@/shared/kernel/to-action-result";

const cursorSchema = z
  .object({
    visto: z.boolean(),
    criadoEm: z.iso.datetime({ offset: true }),
    id: z.guid(),
  })
  .nullish();

export async function listarNotificacoesAction(
  cursor: unknown,
): Promise<ActionResult<PaginaDeNotificacoes>> {
  const parsed = cursorSchema.safeParse(cursor);
  if (!parsed.success) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Cursor inválido.",
        fields: z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
      },
    };
  }

  const listar = await makeListarNotificacoes();
  return toActionResult(await listar.execute(parsed.data ?? null));
}

export async function contarNotificacoesNaoVistasAction(): Promise<ActionResult<number>> {
  const contar = await makeContarNotificacoesNaoVistas();
  return toActionResult(await contar.execute());
}

export async function marcarNotificacaoVistaAction(
  notificacaoId: unknown,
): Promise<ActionResult<void>> {
  const parsed = z.guid().safeParse(notificacaoId);
  if (!parsed.success) {
    return { ok: false, error: { code: "VALIDATION_ERROR", message: "Notificação inválida." } };
  }

  const marcar = await makeMarcarNotificacaoVista();
  return toActionResult(await marcar.execute(parsed.data));
}
