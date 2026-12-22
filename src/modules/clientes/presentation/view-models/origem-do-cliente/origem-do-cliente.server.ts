import "server-only";

import { makeObterOrigemDoCliente } from "@/main/clientes.factory";

import { linhasDaOrigem, type LinhaDaOrigem } from "./origem-do-cliente.presenter";

export async function carregarOrigemDoCliente(
  clienteId: string,
): Promise<{ falhou: boolean; linhas: LinhaDaOrigem[] | null }> {
  const lida = await (await makeObterOrigemDoCliente()).execute(clienteId);
  if (!lida.ok) return { falhou: true, linhas: null };
  return { falhou: false, linhas: lida.value ? linhasDaOrigem(lida.value) : null };
}

export async function carregarFimDaResponsabilidade(
  clienteId: string,
): Promise<{ fim: string | null } | null> {
  const lida = await (await makeObterOrigemDoCliente()).execute(clienteId);
  if (!lida.ok || !lida.value) return null;
  return { fim: lida.value.dataFimResponsabilidade };
}
