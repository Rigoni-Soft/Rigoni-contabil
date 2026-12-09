type ServicoDoCatalogo = {
  id: string;
  rotulo: string;
};

export const SERVICOS_DO_CLIENTE = [
  { id: "das", rotulo: "Guia de imposto" },
  { id: "parcelamento", rotulo: "Guia de parcelamento" },
  { id: "cnd", rotulo: "CND" },
] as const satisfies readonly ServicoDoCatalogo[];

export type IdDeServico = (typeof SERVICOS_DO_CLIENTE)[number]["id"];

export const IDS_DE_SERVICO = SERVICOS_DO_CLIENTE.map(({ id }) => id);

export function ehServicoDoCliente(id: string): id is IdDeServico {
  return SERVICOS_DO_CLIENTE.some((servico) => servico.id === id);
}

export function rotuloDoServico(id: IdDeServico): string {
  return SERVICOS_DO_CLIENTE.find((servico) => servico.id === id)!.rotulo;
}
