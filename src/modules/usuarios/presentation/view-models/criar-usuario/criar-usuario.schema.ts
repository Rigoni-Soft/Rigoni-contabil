import { z } from "zod";

import { SLUG_DE_SETOR } from "@/shared/kernel/setores";

export const criarUsuarioSchema = z.object({
  nome: z.string().min(1, "Nome obrigatório"),
  email: z.email("E-mail inválido"),
  papel: z.enum(["lider_setor", "funcionario"], "Papel obrigatório"),
  setor: z.string("Setor obrigatório").pipe(z.string().regex(SLUG_DE_SETOR, "Setor inválido")),
});

export type CriarUsuarioFormValues = z.infer<typeof criarUsuarioSchema>;
