import { TAMANHO_MAXIMO_DO_MOTIVO } from "@/shared/kernel/minimos-da-ficha";

export type SituacaoDaBaixa = "sem_baixa" | "agendada" | "baixada";

export type CamposDaBaixa = {
  dataDeFim: string;
  motivo: string;
  escritorioQueAssume: string;
  contatoNome: string;
  contatoTelefone: string;
};

export const CAMPOS_VAZIOS_DA_BAIXA: CamposDaBaixa = {
  dataDeFim: "",
  motivo: "",
  escritorioQueAssume: "",
  contatoNome: "",
  contatoTelefone: "",
};

export const TAMANHO_MAXIMO_DO_MOTIVO_DA_BAIXA = TAMANHO_MAXIMO_DO_MOTIVO;

/** `hoje` e `dataDeFim` em AAAA-MM-DD. A data de fim passada (ou de hoje) já inativa o Cliente. */
export function situacaoDaBaixa(dataDeFim: string | null, hoje: string): SituacaoDaBaixa {
  if (!dataDeFim) return "sem_baixa";
  return dataDeFim > hoje ? "agendada" : "baixada";
}

export const dataPorExtenso = (iso: string): string => {
  const [ano, mes, dia] = iso.split("-");
  return `${dia}/${mes}/${ano}`;
};

export function erroDaBaixa(campos: CamposDaBaixa): string | undefined {
  if (!campos.dataDeFim) return "Informe a data de fim da responsabilidade.";
  if (!campos.motivo.trim()) return "Escreva o motivo da baixa.";
  return undefined;
}

export function passoDaBaixa(campos: CamposDaBaixa): Record<string, string> {
  const limpos = {
    dataDeFim: campos.dataDeFim,
    motivo: campos.motivo.trim(),
    escritorioQueAssume: campos.escritorioQueAssume.trim(),
    contatoNome: campos.contatoNome.trim(),
    contatoTelefone: campos.contatoTelefone.trim(),
  };
  return Object.fromEntries(Object.entries(limpos).filter(([, valor]) => valor !== ""));
}

const texto = (valor: unknown): string => (typeof valor === "string" ? valor.trim() : "");

/** O que a tela da Ficha de baixa mostra: só o que foi preenchido. */
export function dadosDaBaixa(passos: Record<string, Record<string, unknown>>) {
  const baixa = passos.baixa ?? {};
  const fim = texto(baixa.dataDeFim);
  const contato = [texto(baixa.contatoNome), texto(baixa.contatoTelefone)]
    .filter(Boolean)
    .join(", ");
  return [
    {
      rotulo: "Empresa",
      valor: texto(Array.isArray(passos.empresa?.razaoSocial) ? passos.empresa.razaoSocial[0] : ""),
    },
    { rotulo: "Fim da responsabilidade", valor: fim ? dataPorExtenso(fim) : "" },
    { rotulo: "Motivo", valor: texto(baixa.motivo) },
    { rotulo: "Escritório que assume", valor: texto(baixa.escritorioQueAssume) },
    { rotulo: "Contato do escritório", valor: contato },
  ].filter((dado) => dado.valor !== "");
}
