import { z } from "zod";

import type { DocumentoDaFichaDto } from "@/modules/fichas/application/dtos/ficha.dto";

export const documentoDaFichaRowSchema = z.object({
  id: z.string(),
  categoria: z.string(),
  socio_ref: z.string().nullable(),
  rotulo: z.string().nullable(),
  versao: z.number(),
  nome_do_arquivo: z.string(),
  tipo_mime: z.string(),
  tamanho_em_bytes: z.number(),
  enviado_em: z.string(),
});

export const COLUNAS_DO_DOCUMENTO_DA_FICHA =
  "id, categoria, socio_ref, rotulo, versao, nome_do_arquivo, tipo_mime, tamanho_em_bytes, enviado_em";

export function documentoDaFichaDeRow(
  linha: z.infer<typeof documentoDaFichaRowSchema>,
): DocumentoDaFichaDto {
  return {
    id: linha.id,
    categoria: linha.categoria,
    socioRef: linha.socio_ref,
    rotulo: linha.rotulo,
    versao: linha.versao,
    nomeDoArquivo: linha.nome_do_arquivo,
    tipoMime: linha.tipo_mime,
    tamanhoEmBytes: linha.tamanho_em_bytes,
    enviadoEm: linha.enviado_em,
  };
}
