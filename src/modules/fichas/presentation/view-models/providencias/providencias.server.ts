import "server-only";

import {
  makeListarProvidenciasDaFicha,
  makeListarProvidenciasDoCliente,
} from "@/main/fichas.factory";

export async function carregarProvidenciasDaFicha(fichaId: string) {
  const listar = await makeListarProvidenciasDaFicha();
  return listar.execute(fichaId);
}

export async function carregarProvidenciasDoCliente(clienteId: string) {
  const listar = await makeListarProvidenciasDoCliente();
  return listar.execute(clienteId);
}
