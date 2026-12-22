import { cnpjValido } from "@/shared/kernel/cnpj";
import { dataIsoValida } from "@/shared/kernel/data-iso";
import { REGIMES } from "@/shared/kernel/regimes";

export const TAMANHO_MAXIMO_DO_MOTIVO = 1000;
export const MENSAGEM_DO_MOTIVO = `Escreva o motivo da devolução (até ${TAMANHO_MAXIMO_DO_MOTIVO} caracteres).`;
export const MENSAGEM_NOME = "Informe o nome da empresa.";
export const MENSAGEM_DATA = "Informe a data.";
export const MENSAGEM_REGIME = "Informe o Regime.";

export const MENSAGEM_CNPJ_DA_TRANSFERENCIA = "Informe um CNPJ válido.";
export const TAMANHO_MAXIMO_DO_ESCRITORIO_ANTIGO = 200;
export const MENSAGEM_ESCRITORIO_ANTIGO = `Informe o escritório antigo (até ${TAMANHO_MAXIMO_DO_ESCRITORIO_ANTIGO} caracteres).`;
export const MENSAGEM_DATA_DE_INICIO = "Informe a data de início da responsabilidade.";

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

export function pendenciasMinimasDaTransferencia(passos: DadosDosPassos): string[] {
  const empresa = passos.empresa ?? {};
  const escritorio =
    typeof empresa.escritorioAntigo === "string" ? empresa.escritorioAntigo.trim() : "";
  const dataDeInicio = typeof empresa.dataDeInicio === "string" ? empresa.dataDeInicio : "";
  const pendencias: string[] = [];
  if (!(typeof empresa.cnpj === "string" && cnpjValido(empresa.cnpj))) {
    pendencias.push(MENSAGEM_CNPJ_DA_TRANSFERENCIA);
  }
  if (escritorio === "" || escritorio.length > TAMANHO_MAXIMO_DO_ESCRITORIO_ANTIGO) {
    pendencias.push(MENSAGEM_ESCRITORIO_ANTIGO);
  }
  if (!dataIsoValida(dataDeInicio)) pendencias.push(MENSAGEM_DATA_DE_INICIO);
  return pendencias;
}
