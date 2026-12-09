import { z } from "zod";

import { PAPEIS } from "@/modules/usuarios/domain/value-objects/papel.vo";
import { SLUG_DE_SETOR } from "@/shared/kernel/setores";

export const perfilRowSchema = z.object({
  id: z.string(),
  nome: z.string(),
  email: z.string(),
  papel: z.enum(PAPEIS),
  setor: z.string().regex(SLUG_DE_SETOR, "Setor inválido"),
  senha_trocada_em: z.string().nullable(),
  senha_auth_alterada_em: z.string().nullable(),
  senha_provisoria_expira_em: z.string(),
  desativado_em: z.string().nullable(),
  banido_em: z.string().nullable(),
  avatar_atualizado_em: z.string().nullable(),
});

export type PerfilRowDto = z.infer<typeof perfilRowSchema>;

export const nomeDePerfilRowSchema = perfilRowSchema.pick({ id: true, nome: true });

export const pessoaDaBuscaRowSchema = z.object({
  id: z.string(),
  nome: z.string(),
  setor: z.string(),
  papel: z.string(),
});
