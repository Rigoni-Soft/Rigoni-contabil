import "server-only";

import { makeListarFichas } from "@/main/fichas.factory";
import type { FichaResumoDto } from "@/modules/fichas/application/dtos/ficha.dto";
import type { AppError } from "@/shared/errors/app.error";
import { ok, type Result } from "@/shared/kernel/result";

export async function carregarFichas() {
  const listar = await makeListarFichas();
  return listar.execute({});
}

export async function carregarFila(estados: string[]): Promise<Result<FichaResumoDto[], AppError>> {
  const listar = await makeListarFichas();
  const porEstado = await Promise.all(estados.map((estado) => listar.execute({ estado })));
  const fichas: FichaResumoDto[] = [];
  for (const resultado of porEstado) {
    if (!resultado.ok) return resultado;
    fichas.push(...resultado.value);
  }
  return ok(fichas.sort((a, b) => b.criadaEm.localeCompare(a.criadaEm)));
}
