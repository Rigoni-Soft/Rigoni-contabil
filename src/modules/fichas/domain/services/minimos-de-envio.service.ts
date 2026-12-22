import type { TipoDeFichaValor } from "@/modules/fichas/domain/value-objects/tipo-de-ficha.vo";
import {
  pendenciasMinimasDaAbertura,
  pendenciasMinimasDaBaixa,
  pendenciasMinimasDaTransferencia,
  type DadosDosPassos,
} from "@/shared/kernel/minimos-da-ficha";

export function pendenciasParaEnviar(tipo: TipoDeFichaValor, passos: DadosDosPassos): string[] {
  if (tipo === "abertura") return pendenciasMinimasDaAbertura(passos);
  if (tipo === "baixa") return pendenciasMinimasDaBaixa(passos);
  return tipo === "transferencia" ? pendenciasMinimasDaTransferencia(passos) : [];
}
