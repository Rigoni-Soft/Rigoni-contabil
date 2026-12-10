import { z } from "zod";

export const passoRowSchema = z.object({
  passo: z.string(),
  dados: z.record(z.string(), z.unknown()),
});

export const fichaRowSchema = z.object({
  id: z.string(),
  tipo: z.string(),
  estado: z.string(),
  criada_por: z.string(),
  ficha_passos: z.array(passoRowSchema),
});

export const resumoRowSchema = z.object({
  id: z.string(),
  tipo: z.string(),
  estado: z.string(),
  criada_em: z.string(),
  atualizada_em: z.string(),
  ficha_passos: z.array(passoRowSchema),
});

export const eventoRowSchema = z.object({
  id: z.string(),
  evento: z.string(),
  ator_nome: z.string(),
  motivo: z.string().nullable(),
  criado_em: z.string(),
});
