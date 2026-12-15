import "server-only";

import { makeObterOrigemDoCliente } from "@/main/clientes.factory";

import { linhasDaOrigem, type LinhaDaOrigem } from "./origem-do-cliente.presenter";

export async function carregarOrigemDoCliente(clienteId: string): Promise<LinhaDaOrigem[] | null> {
  const lida = await (await makeObterOrigemDoCliente()).execute(clienteId);
  return lida.ok && lida.value ? linhasDaOrigem(lida.value) : null;
}
