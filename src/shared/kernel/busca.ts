import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";
import { palavrasDaBusca } from "@/shared/kernel/texto";

export type ConsultaDeBusca = { padroes: readonly string[]; limite: number };

export const TIPO_PESSOA = "pessoa";
export const TIPO_ATIVIDADE = "atividade";
export const TIPO_FICHA = "ficha";

export type ItemDaBusca = {
  id: string;
  titulo: string;
  subtitulo?: string;
  dados?: Readonly<Record<string, string>>;
};

export type GrupoDaBusca = { tipo: string; itens: ItemDaBusca[]; temMais: boolean };

export interface FonteDeBuscaPort {
  readonly tipo: string;
  buscar(consulta: ConsultaDeBusca): Promise<Result<ItemDaBusca[], AppError>>;
}

const METACARACTERES_DA_EXPRESSAO = /[.*+?^${}()|[\]\\]/g;

const TRACOS_TIPOGRAFICOS = /[\u2010-\u2015\u2212]/g;
const APOSTROFOS_TIPOGRAFICOS = /[‘’]/g;
const ASPAS_TIPOGRAFICAS = /[“”]/g;

function pontuacaoComoNoBanco(termo: string): string {
  return termo
    .replace(TRACOS_TIPOGRAFICOS, "-")
    .replace(APOSTROFOS_TIPOGRAFICOS, "'")
    .replace(ASPAS_TIPOGRAFICAS, '"');
}

export function padroesDaBusca(termo: string): string[] {
  return palavrasDaBusca(pontuacaoComoNoBanco(termo)).map((palavra) =>
    palavra.replace(METACARACTERES_DA_EXPRESSAO, "\\$&"),
  );
}
