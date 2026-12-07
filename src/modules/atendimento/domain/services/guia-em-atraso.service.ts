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

const NOMES_CURTOS_DOS_MESES = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];

function mesPorExtenso(anoMes: string): string {
  const [ano, mes] = anoMes.split("-");
  return `${NOMES_CURTOS_DOS_MESES[Number(mes) - 1]}/${ano}`;
}

export function mesesDaJanelaDeAtraso(tipo: TipoDeGuiaEmAtraso, agora: Date): MesEmAtraso[] {
  const corrente = mesAtual(agora);
  return Array.from({ length: MESES_DA_JANELA }, (_, indice) => {
    const vencimento = mesVizinho(corrente, -(indice + 1));
    const competencia = mesVizinho(vencimento, -MESES_DA_COMPETENCIA_AO_VENCIMENTO[tipo]);
    const rotulo = `vence em ${mesPorExtenso(vencimento)} (competência ${mesPorExtenso(competencia)})`;
    return { vencimento, competencia, rotulo };
  });
}
