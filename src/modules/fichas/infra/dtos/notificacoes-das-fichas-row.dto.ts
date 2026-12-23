import { z } from "zod";

export const eventosPendentesRowSchema = z.array(z.object({ ficha_id: z.string() }));

export const linksExpiradosRowSchema = z.array(z.object({ id: z.string() }));

export const prazosEmAbertoRowSchema = z.array(
  z.object({ ficha_id: z.string(), chave: z.string(), prazo: z.string() }),
);
