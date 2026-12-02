"use server";

import { z } from "zod";

import { makeListarAcoesSobrePessoa } from "@/main/usuarios.factory";
import type { AcaoSobrePessoaDto } from "@/modules/usuarios/application/ports/in/listar-acoes-sobre-pessoa.provider";
import type { ActionResult } from "@/shared/dtos/action-result.dto";
import { toActionResult } from "@/shared/kernel/to-action-result";

const schema = z.object({ usuarioId: z.uuid() });

export async function listarAcoesSobrePessoaAction(
  input: unknown,
): Promise<ActionResult<AcaoSobrePessoaDto[]>> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: { code: "VALIDATION_ERROR", message: "Usuário inválido." } };
  }

  const listarAcoes = await makeListarAcoesSobrePessoa();
  return toActionResult(await listarAcoes.execute(parsed.data));
}
