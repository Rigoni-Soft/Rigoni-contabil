import "server-only";

import { makeListarFichas } from "@/main/fichas.factory";
import type { FichaResumoDto } from "@/modules/fichas/application/dtos/ficha.dto";
import {
  cardsDasFilas,
  filasDoAtor,
  type Fila,
} from "@/modules/fichas/presentation/view-models/lista-de-fichas/lista-de-fichas.presenter";
import type { AppError } from "@/shared/errors/app.error";
import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { ok, type Result } from "@/shared/kernel/result";

export async function carregarTelaDeFichas(filas: Fila[], filaPedida?: string | string[]) {
  const escolhida = filas.find(({ id }) => id === filaPedida);
  const fichas = escolhida ? await carregarFila(escolhida) : await carregarFichas();
  return fichas.ok ? { fichas: fichas.value, escolhida } : null;
}

export async function carregarFilasDaTelaInicial(sessao: Parameters<typeof filasDoAtor>[0]) {
  return pode(sessao, "ver_ficha") ? carregarCardsDasFilas(filasDoAtor(sessao)) : undefined;
}

async function carregarCardsDasFilas(filas: Fila[]) {
  const porFila = await Promise.all(filas.map(carregarFila));
  const lidas = porFila.flatMap((resultado) => (resultado.ok ? [resultado.value] : []));
  return lidas.length === filas.length ? cardsDasFilas(filas, lidas) : null;
}

async function carregarFichas() {
  const listar = await makeListarFichas();
  return listar.execute({});
}

async function carregarFila({
  estados,
  tipo,
  comPedidoDeCancelamento,
}: Pick<Fila, "estados" | "tipo" | "comPedidoDeCancelamento">): Promise<
  Result<FichaResumoDto[], AppError>
> {
  const listar = await makeListarFichas();
  const porEstado = await Promise.all(
    estados.map((estado) => listar.execute({ estado, tipo, comPedidoDeCancelamento })),
  );
  const fichas: FichaResumoDto[] = [];
  for (const resultado of porEstado) {
    if (!resultado.ok) return resultado;
    fichas.push(...resultado.value);
  }
  return ok(fichas.sort((a, b) => b.criadaEm.localeCompare(a.criadaEm)));
}
