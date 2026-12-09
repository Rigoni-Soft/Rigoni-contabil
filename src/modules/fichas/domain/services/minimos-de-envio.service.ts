import type { TipoDeFichaValor } from "@/modules/fichas/domain/value-objects/tipo-de-ficha.vo";
import { REGIMES } from "@/shared/kernel/regimes";

export type DadosDosPassos = Readonly<Record<string, Readonly<Record<string, unknown>>>>;

const preenchido = (valor: unknown): boolean => typeof valor === "string" && valor.trim() !== "";

function pendenciasDaAbertura(passos: DadosDosPassos): string[] {
  const empresa = passos.empresa ?? {};
  const nomes = Array.isArray(empresa.razaoSocial) ? empresa.razaoSocial : [];
  const pendencias: string[] = [];
  if (!preenchido(nomes[0])) pendencias.push("Informe o nome da empresa.");
  if (!preenchido(empresa.data)) pendencias.push("Informe a data.");
  if (!REGIMES.includes(empresa.regime as (typeof REGIMES)[number])) {
    pendencias.push("Informe o Regime.");
  }
  return pendencias;
}

export function pendenciasParaEnviar(tipo: TipoDeFichaValor, passos: DadosDosPassos): string[] {
  return tipo === "abertura" ? pendenciasDaAbertura(passos) : [];
}
