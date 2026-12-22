import { formatarDataIso } from "@/shared/kernel/data-iso";
import {
  TAMANHO_MAXIMO_DO_ESCRITORIO_QUE_ASSUME,
  TAMANHO_MAXIMO_DO_MOTIVO,
  TAMANHO_MAXIMO_DO_NOME_DO_CONTATO,
  TAMANHO_MAXIMO_DO_TELEFONE_DO_CONTATO,
} from "@/shared/kernel/minimos-da-ficha";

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

export const TAMANHOS_DOS_CAMPOS_DA_BAIXA: Record<
  "motivo" | "escritorioQueAssume" | "contatoNome" | "contatoTelefone",
  number
> = {
  motivo: TAMANHO_MAXIMO_DO_MOTIVO,
  escritorioQueAssume: TAMANHO_MAXIMO_DO_ESCRITORIO_QUE_ASSUME,
  contatoNome: TAMANHO_MAXIMO_DO_NOME_DO_CONTATO,
  contatoTelefone: TAMANHO_MAXIMO_DO_TELEFONE_DO_CONTATO,
};

export function situacaoDaBaixa(dataDeFim: string | null, hoje: string): SituacaoDaBaixa {
  if (!dataDeFim) return "sem_baixa";
  return dataDeFim > hoje ? "agendada" : "baixada";
}

export function baixaParaATela(dataDeFim: string | null, hoje: string) {
  return {
    situacao: situacaoDaBaixa(dataDeFim, hoje),
    dataDeFim: dataDeFim ? formatarDataIso(dataDeFim) : undefined,
  };
}

export type ErrosDosCamposDaBaixa = { dataDeFim?: string; motivo?: string };

export function errosDosCamposDaBaixa(campos: CamposDaBaixa): ErrosDosCamposDaBaixa {
  return {
    ...(!campos.dataDeFim && { dataDeFim: "Informe a data de fim da responsabilidade." }),
    ...(!campos.motivo.trim() && { motivo: "Escreva o motivo da baixa." }),
  };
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
    { rotulo: "Fim da responsabilidade", valor: fim ? formatarDataIso(fim) : "" },
    { rotulo: "Motivo", valor: texto(baixa.motivo) },
    { rotulo: "Escritório que assume", valor: texto(baixa.escritorioQueAssume) },
    { rotulo: "Contato do escritório", valor: contato },
  ].filter((dado) => dado.valor !== "");
}
