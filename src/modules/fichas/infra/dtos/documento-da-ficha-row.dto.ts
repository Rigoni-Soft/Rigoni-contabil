import { z } from "zod";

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
