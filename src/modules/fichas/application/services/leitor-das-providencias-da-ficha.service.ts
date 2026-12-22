import type { DocumentoDaFichaRepository } from "@/modules/fichas/application/ports/out/documento-da-ficha.repository";
import type { ProvidenciaRepository } from "@/modules/fichas/application/ports/out/providencia.repository";
import type { Ficha } from "@/modules/fichas/domain/entities/ficha.entity";
import {
  montarProvidencias,
  type ProvidenciaDaFicha,
} from "@/modules/fichas/domain/services/providencias-da-ficha.service";
import type { AppError } from "@/shared/errors/app.error";
import type { TipoDeFichaDoCatalogo } from "@/shared/kernel/catalogo-de-providencias";
import { ok, type Result } from "@/shared/kernel/result";

export async function lerProvidenciasDaFicha(
  ficha: Ficha,
  providencias: ProvidenciaRepository,
  documentos: DocumentoDaFichaRepository,
): Promise<Result<ProvidenciaDaFicha[], AppError>> {
  const lidas = await providencias.lerDaFicha(ficha.id);
  if (!lidas.ok) return lidas;
  const anexados = await documentos.listar(ficha.id);
  if (!anexados.ok) return anexados;
  return ok(
    montarProvidencias(
      lidas.value.catalogo,
      ficha.tipo.valor as TipoDeFichaDoCatalogo,
      ficha.passos,
      lidas.value.registros,
      anexados.value.map((documento) => documento.categoria),
      lidas.value.regimeAnterior ?? null,
    ),
  );
}
