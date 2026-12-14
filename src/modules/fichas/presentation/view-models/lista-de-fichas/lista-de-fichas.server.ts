import "server-only";

import { makeListarFichas } from "@/main/fichas.factory";
import type { FichaResumoDto } from "@/modules/fichas/application/dtos/ficha.dto";
import {
  cardsDasFilas,
  type Fila,
} from "@/modules/fichas/presentation/view-models/lista-de-fichas/lista-de-fichas.presenter";
import type { AppError } from "@/shared/errors/app.error";
import { ok, type Result } from "@/shared/kernel/result";

export async function carregarTelaDeFichas(filas: Fila[], filaPedida?: string | string[]) {
  const porFila = await Promise.all(filas.map(({ estados }) => carregarFila(estados)));
  const indice = filas.findIndex(({ id }) => id === filaPedida);
  const fichas = indice >= 0 ? porFila[indice]! : await carregarFichas();
  if (!fichas.ok || porFila.some((resultado) => !resultado.ok)) return null;
  return {
    fichas: fichas.value,
    escolhida: filas[indice],
    cards: cardsDasFilas(
      filas,
      porFila.map((resultado) => (resultado.ok ? resultado.value : [])),
      filas[indice]?.id,
    ),
  };
}

async function carregarFichas() {
  const listar = await makeListarFichas();
  return listar.execute({});
}

async function carregarFila(estados: string[]): Promise<Result<FichaResumoDto[], AppError>> {
  const listar = await makeListarFichas();
  const porEstado = await Promise.all(estados.map((estado) => listar.execute({ estado })));
  const fichas: FichaResumoDto[] = [];
  for (const resultado of porEstado) {
    if (!resultado.ok) return resultado;
    fichas.push(...resultado.value);
  }
  return ok(fichas.sort((a, b) => b.criadaEm.localeCompare(a.criadaEm)));
}
