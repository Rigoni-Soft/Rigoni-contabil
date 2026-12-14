"use server";

import {
  makeAbrirLinkDoProspect,
  makeAnexarPeloLink,
  makeBuscarAtividadeDoProspect,
  makePreencherPeloLink,
} from "@/main/fichas-publica.factory";
import type { AtividadeSugeridaDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type { FichaDoProspectDto } from "@/modules/fichas/application/dtos/prospect.dto";
import {
  abrirLinkSchema,
  anexarPeloLinkSchema,
  buscarAtividadePeloLinkSchema,
  preencherPeloLinkSchema,
} from "@/modules/fichas/presentation/view-models/prospect/prospect.schema";
import type { ActionResult } from "@/shared/dtos/action-result.dto";
import { toActionResult } from "@/shared/kernel/to-action-result";

const entradaInvalida = {
  ok: false,
  error: { code: "VALIDATION_ERROR", message: "Dados inválidos." },
} as const;

export async function abrirLinkDoProspectAction(
  input: unknown,
): Promise<ActionResult<FichaDoProspectDto>> {
  const parsed = abrirLinkSchema.safeParse(input);
  if (!parsed.success) return entradaInvalida;
  return toActionResult(await makeAbrirLinkDoProspect().execute(parsed.data.token));
}

export async function preencherPeloLinkAction(input: unknown): Promise<ActionResult<null>> {
  const parsed = preencherPeloLinkSchema.safeParse(input);
  if (!parsed.success) return entradaInvalida;
  const resultado = await makePreencherPeloLink().execute(parsed.data);
  return resultado.ok ? { ok: true, data: null } : toActionResult(resultado);
}

export async function anexarPeloLinkAction(formData: FormData): Promise<ActionResult<null>> {
  const parsed = anexarPeloLinkSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return entradaInvalida;
  const resultado = await makeAnexarPeloLink().execute(parsed.data);
  return resultado.ok ? { ok: true, data: null } : toActionResult(resultado);
}

export async function buscarAtividadePeloLinkAction(
  input: unknown,
): Promise<ActionResult<AtividadeSugeridaDto[]>> {
  const parsed = buscarAtividadePeloLinkSchema.safeParse(input);
  if (!parsed.success) return entradaInvalida;
  return toActionResult(await makeBuscarAtividadeDoProspect().execute(parsed.data));
}
