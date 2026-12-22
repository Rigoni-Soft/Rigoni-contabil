import "server-only";

import { makeObterOrigemDoCliente } from "@/main/clientes.factory";

import { dataPorExtenso, situacaoDaBaixa } from "./baixa-do-cliente.presenter";

const hojeEmSaoPaulo = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(new Date());

/** Sem leitura da origem (falha ou Cliente antigo) não se oferece nada de baixa. */
export async function carregarSituacaoDaBaixa(clienteId: string) {
  const lida = await (await makeObterOrigemDoCliente()).execute(clienteId);
  if (!lida.ok || !lida.value) return null;
  const fim = lida.value.dataFimResponsabilidade;
  return {
    situacao: situacaoDaBaixa(fim, hojeEmSaoPaulo()),
    dataDeFim: fim ? dataPorExtenso(fim) : undefined,
  };
}
