"use server";

import { makeListarPessoas } from "@/main/usuarios.factory";
import type { PessoaListadaDto } from "@/modules/usuarios/application/dtos/usuario.dto";
import { listarPessoasSchema } from "@/modules/usuarios/presentation/view-models/listar-pessoas/listar-pessoas.schema";
import type { ActionResult } from "@/shared/dtos/action-result.dto";
import { toActionResult } from "@/shared/kernel/to-action-result";

export async function listarPessoasAction(
  input: unknown,
): Promise<ActionResult<PessoaListadaDto[]>> {
  const parsed = listarPessoasSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: { code: "VALIDATION_ERROR", message: "Filtro inválido." } };
  }

  const listarPessoas = await makeListarPessoas();
  return toActionResult(await listarPessoas.execute(parsed.data));
}
