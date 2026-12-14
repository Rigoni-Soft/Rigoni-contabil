import { REGIMES } from "@/shared/kernel/regimes";

export const TAMANHO_MAXIMO_DO_MOTIVO = 1000;
export const MENSAGEM_DO_MOTIVO = `Escreva o motivo da devolução (até ${TAMANHO_MAXIMO_DO_MOTIVO} caracteres).`;
export const MENSAGEM_NOME = "Informe o nome da empresa.";
export const MENSAGEM_DATA = "Informe a data.";
export const MENSAGEM_REGIME = "Informe o Regime.";

export type DadosDosPassos = Readonly<Record<string, Readonly<Record<string, unknown>>>>;

const preenchido = (valor: unknown): boolean => typeof valor === "string" && valor.trim() !== "";

export function pendenciasMinimasDaAbertura(passos: DadosDosPassos): string[] {
  const empresa = passos.empresa ?? {};
  const nomes = Array.isArray(empresa.razaoSocial) ? empresa.razaoSocial : [];
  const pendencias: string[] = [];
  if (!preenchido(nomes[0])) pendencias.push(MENSAGEM_NOME);
  if (!preenchido(empresa.data)) pendencias.push(MENSAGEM_DATA);
  if (!REGIMES.includes(empresa.regime as (typeof REGIMES)[number])) {
    pendencias.push(MENSAGEM_REGIME);
  }
  return pendencias;
}
