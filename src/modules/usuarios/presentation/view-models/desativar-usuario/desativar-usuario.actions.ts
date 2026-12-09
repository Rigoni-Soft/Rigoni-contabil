"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { makeContarTrabalhoDaPessoa, makeDesativarUsuario } from "@/main/usuarios.factory";
import type { TrabalhoDaPessoa } from "@/modules/usuarios/application/ports/out/desativacao.provider";
import type { ActionResult } from "@/shared/dtos/action-result.dto";
import { ROTA_ADM_FUNCIONARIOS } from "@/shared/kernel/setores";
import { toActionResult } from "@/shared/kernel/to-action-result";

const schema = z.object({ usuarioId: z.guid() });

export async function contarTrabalhoDaPessoaAction(
  input: unknown,
): Promise<ActionResult<TrabalhoDaPessoa>> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: { code: "VALIDATION_ERROR", message: "Usuário inválido." } };
  }

  const contarTrabalho = await makeContarTrabalhoDaPessoa();
  return toActionResult(await contarTrabalho.execute(parsed.data));
}

export async function desativarUsuarioAction(input: unknown): Promise<ActionResult<null>> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: { code: "VALIDATION_ERROR", message: "Usuário inválido." } };
  }

  const desativarUsuario = await makeDesativarUsuario();
  const resultado = await desativarUsuario.execute(parsed.data);
  if (resultado.ok || resultado.error.code === "INCONSISTENT_STATE") {
    revalidatePath("/admin/usuarios");
    revalidatePath(ROTA_ADM_FUNCIONARIOS, "layout");
  }
  if (!resultado.ok) {
    return { ok: false, error: { code: resultado.error.code, message: resultado.error.message } };
  }

  return { ok: true, data: null };
}
