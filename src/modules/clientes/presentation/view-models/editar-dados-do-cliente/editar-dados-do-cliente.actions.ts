"use server";

import { z } from "zod";

import { makeEditarDadosDoCliente } from "@/main/clientes.factory";
import type { DadosDoCliente } from "@/modules/clientes/application/dtos/dados-do-cliente.dto";
import { editarDadosDoClienteSchema } from "@/modules/clientes/presentation/view-models/editar-dados-do-cliente/editar-dados-do-cliente.schema";
import type { ActionResult } from "@/shared/dtos/action-result.dto";
import { toActionResult } from "@/shared/kernel/to-action-result";

export async function editarDadosDoClienteAction(
  input: unknown,
): Promise<ActionResult<DadosDoCliente>> {
  const parsed = editarDadosDoClienteSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Dados inválidos.",
        fields: z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
      },
    };
  }

  const editar = await makeEditarDadosDoCliente();
  return toActionResult(await editar.execute(parsed.data));
}
