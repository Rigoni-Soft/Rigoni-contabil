import { z } from "zod";

import { TAMANHO_MAXIMO_DO_TERMO_DE_BUSCA } from "@/shared/kernel/texto";

const dataOuVazio = z.iso.date().or(z.literal(""));
const resultadoOuVazio = z.enum(["sucesso", "falha", "falha_compensacao"]).or(z.literal(""));
const atorOuVazio = z.guid("Identificador de ator inválido.").or(z.literal(""));
const termoDeBusca = z.string().max(TAMANHO_MAXIMO_DO_TERMO_DE_BUSCA, "Termo longo demais.");

export const filtroFeedSchema = z
  .object({
    setor: z.string().optional(),
    ator: atorOuVazio.optional(),
    acao: termoDeBusca.optional(),
    alvo: termoDeBusca.optional(),
    resultado: resultadoOuVazio.optional(),
    dataInicio: dataOuVazio.optional(),
    dataFim: dataOuVazio.optional(),
  })
  .superRefine((v, ctx) => {
    const temInicio = !!v.dataInicio;
    const temFim = !!v.dataFim;
    const periodoComUmaPontaSo = temInicio !== temFim;
    const inicioDepoisDoFim = temInicio && temFim && v.dataInicio! > v.dataFim!;

    if (periodoComUmaPontaSo) {
      ctx.addIssue({
        code: "custom",
        message: "Informe as duas datas do período (De e Até).",
        path: [temInicio ? "dataFim" : "dataInicio"],
      });
      return;
    }

    if (inicioDepoisDoFim) {
      ctx.addIssue({
        code: "custom",
        message: "O início do período não pode ser depois do fim.",
        path: ["dataFim"],
      });
    }
  });

export const buscarAtoresSchema = z.object({
  termo: termoDeBusca,
});

export type FiltroFeedValues = z.infer<typeof filtroFeedSchema>;
