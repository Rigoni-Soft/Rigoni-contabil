import type { AppError } from "@/shared/errors/app.error";
import type { Result } from "@/shared/kernel/result";
import { palavrasDaBusca } from "@/shared/kernel/texto";

export type ConsultaDeBusca = { padroes: readonly string[]; limite: number };

export type ItemDaBusca = { id: string; titulo: string; subtitulo?: string };

export interface FonteDeBusca {
  readonly tipo: string;
  buscar(consulta: ConsultaDeBusca): Promise<Result<ItemDaBusca[], AppError>>;
}

const METACARACTERES_DA_EXPRESSAO = /[.*+?^${}()|[\]\\]/g;

export function padroesDaBusca(termo: string): string[] {
  return palavrasDaBusca(termo).map((palavra) =>
    palavra.replace(METACARACTERES_DA_EXPRESSAO, "\\$&"),
  );
}
