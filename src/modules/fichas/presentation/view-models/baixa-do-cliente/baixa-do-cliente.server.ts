import "server-only";

import { makeObterOrigemDoCliente } from "@/main/clientes.factory";
import { formatarDataIso } from "@/shared/kernel/data-iso";
import { hojeIso } from "@/shared/kernel/mes-atual";

import { situacaoDaBaixa } from "./baixa-do-cliente.presenter";

export async function carregarSituacaoDaBaixa(clienteId: string) {
  const lida = await (await makeObterOrigemDoCliente()).execute(clienteId);
  if (!lida.ok || !lida.value) return null;
  const fim = lida.value.dataFimResponsabilidade;
  return {
    situacao: situacaoDaBaixa(fim, hojeIso()),
    dataDeFim: fim ? formatarDataIso(fim) : undefined,
  };
}
