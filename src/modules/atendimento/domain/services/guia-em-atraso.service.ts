import { mesAtual, mesVizinho } from "@/shared/kernel/mes-atual";

export type TipoDeGuiaEmAtraso = "das_simples" | "das_mei" | "parcelamento" | "darf";

export type MesEmAtraso = { vencimento: string; competencia: string; rotulo: string };

const MESES_DA_JANELA = 12;

const MESES_DA_COMPETENCIA_AO_VENCIMENTO: Record<TipoDeGuiaEmAtraso, number> = {
  das_simples: 1,
  das_mei: 1,
  parcelamento: 0,
  darf: 1,
};

const NOME_CURTO_DO_MES = new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" });

function mesAbreviado(anoMes: string): string {
  const [ano, mes] = anoMes.split("-").map(Number);
  return `${NOME_CURTO_DO_MES.format(Date.UTC(ano, mes - 1)).replace(".", "")}/${ano}`;
}

export function mesesDaJanelaDeAtraso(
  tipo: TipoDeGuiaEmAtraso,
  agora: Date,
  iniciaEm?: string | null,
): MesEmAtraso[] {
  const corrente = mesAtual(agora);
  const mesDeInicio = iniciaEm?.slice(0, 7);
  return Array.from({ length: MESES_DA_JANELA }, (_, indice) => {
    const vencimento = mesVizinho(corrente, -(indice + 1));
    const competencia = mesVizinho(vencimento, -MESES_DA_COMPETENCIA_AO_VENCIMENTO[tipo]);
    const rotulo = `vence em ${mesAbreviado(vencimento)} (competência ${mesAbreviado(competencia)})`;
    return { vencimento, competencia, rotulo };
  }).filter((mes) => !mesDeInicio || mes.competencia >= mesDeInicio);
}
