import { z } from "zod";

export const fichasParaExpurgoRowSchema = z.array(z.object({ ficha_id: z.string() }));
