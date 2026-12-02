import { z } from "zod";

export const perfilDeAtorRowSchema = z.object({
  id: z.string(),
  nome: z.string(),
  setor: z.string(),
  papel: z.string(),
});
