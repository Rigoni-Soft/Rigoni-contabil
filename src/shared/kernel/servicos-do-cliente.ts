import type { TipoDeEnvio } from "@/shared/kernel/tipo-de-envio";

type ServicoDoCatalogo = {
  id: string;
  rotulo: string;
  tipoDeEnvio: TipoDeEnvio | null;
  pedeTipoEMes: boolean;
};

export const SERVICOS_DO_CLIENTE = [
  { id: "das", rotulo: "Guia de imposto", tipoDeEnvio: "das", pedeTipoEMes: false },
  {
    id: "parcelamento",
    rotulo: "Guia de parcelamento",
    tipoDeEnvio: "guia_parcelamento",
    pedeTipoEMes: false,
  },
  { id: "cnd", rotulo: "CND", tipoDeEnvio: null, pedeTipoEMes: false },
] as const satisfies readonly ServicoDoCatalogo[];

export type IdDeServico = (typeof SERVICOS_DO_CLIENTE)[number]["id"];

export type ServicoDoCliente = ServicoDoCatalogo & { id: IdDeServico };

export const IDS_DE_SERVICO = SERVICOS_DO_CLIENTE.map(({ id }) => id);

export function ehServicoDoCliente(id: string): id is IdDeServico {
  return SERVICOS_DO_CLIENTE.some((servico) => servico.id === id);
}

export function rotuloDoServico(id: IdDeServico): string {
  return SERVICOS_DO_CLIENTE.find((servico) => servico.id === id)!.rotulo;
}
