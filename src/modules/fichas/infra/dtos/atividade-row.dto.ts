import { z } from "zod";

export const atividadeRowSchema = z.object({
  cnae: z.string(),
  descricao: z.string(),
  regime_possivel: z.string(),
  anexos: z.array(z.string()),
  elegivel_fator_r: z.boolean(),
});

export const COLUNAS_DA_ATIVIDADE = "cnae, descricao, regime_possivel, anexos, elegivel_fator_r";
