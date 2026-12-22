import type { TipoDeFichaValor } from "@/modules/fichas/domain/value-objects/tipo-de-ficha.vo";
import {
  pendenciasMinimasDaAbertura,
  pendenciasMinimasDaBaixa,
  pendenciasMinimasDaTransferencia,
  type DadosDosPassos,
} from "@/shared/kernel/minimos-da-ficha";

const MINIMOS_POR_TIPO: Partial<Record<TipoDeFichaValor, (passos: DadosDosPassos) => string[]>> = {
  abertura: pendenciasMinimasDaAbertura,
  baixa: pendenciasMinimasDaBaixa,
  transferencia: pendenciasMinimasDaTransferencia,
};

export function pendenciasParaEnviar(tipo: TipoDeFichaValor, passos: DadosDosPassos): string[] {
  return MINIMOS_POR_TIPO[tipo]?.(passos) ?? [];
}
