import { z } from "zod";

import { TAMANHO_MAXIMO_DO_TERMO_DE_BUSCA } from "@/shared/kernel/texto";

export const listarPessoasSchema = z.object({
  setor: z.string().optional(),
  situacao: z.enum(["ativo", "desativado"]).optional(),
  termo: z.string().max(TAMANHO_MAXIMO_DO_TERMO_DE_BUSCA).optional(),
});

export type FiltroDePessoas = z.infer<typeof listarPessoasSchema>;
