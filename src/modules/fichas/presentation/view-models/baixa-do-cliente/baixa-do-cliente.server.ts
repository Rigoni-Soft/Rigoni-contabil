import "server-only";

import { makeObterOrigemDoCliente } from "@/main/clientes.factory";
import { formatarDataIso } from "@/shared/kernel/data-iso";

import { situacaoDaBaixa } from "./baixa-do-cliente.presenter";

const hojeEmSaoPaulo = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(new Date());

export async function carregarSituacaoDaBaixa(clienteId: string) {
  const lida = await (await makeObterOrigemDoCliente()).execute(clienteId);
  if (!lida.ok || !lida.value) return null;
  const fim = lida.value.dataFimResponsabilidade;
  return {
    situacao: situacaoDaBaixa(fim, hojeEmSaoPaulo()),
    dataDeFim: fim ? formatarDataIso(fim) : undefined,
  };
}
