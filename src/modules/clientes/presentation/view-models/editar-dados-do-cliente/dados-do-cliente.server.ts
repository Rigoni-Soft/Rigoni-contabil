import "server-only";

import { makeConsultarDadosDoCliente } from "@/main/clientes.factory";

export async function carregarDadosDoCliente(clienteId: string) {
  const consultar = await makeConsultarDadosDoCliente();
  return consultar.execute(clienteId);
}
