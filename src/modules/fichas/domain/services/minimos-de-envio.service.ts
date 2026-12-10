import type { TipoDeFichaValor } from "@/modules/fichas/domain/value-objects/tipo-de-ficha.vo";
import { pendenciasMinimasDaAbertura, type DadosDosPassos } from "@/shared/kernel/minimos-da-ficha";

export function pendenciasParaEnviar(tipo: TipoDeFichaValor, passos: DadosDosPassos): string[] {
  return tipo === "abertura" ? pendenciasMinimasDaAbertura(passos) : [];
}
