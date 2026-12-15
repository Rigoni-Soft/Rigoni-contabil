import { z } from "zod";

export const fichaPeloTokenSchema = z.object({
  fichaId: z.string(),
  tipo: z.string(),
  estado: z.string(),
  expiraEm: z.string(),
  revogadoEm: z.string().nullable(),
  aceitou: z.boolean(),
  nome: z.string().nullable(),
  contato: z.string().nullable(),
  passos: z.record(z.string(), z.record(z.string(), z.unknown())),
  documentos: z.array(
    z.object({
      categoria: z.string(),
      socioRef: z.string().nullable(),
      rotulo: z.string().nullable(),
      versao: z.number(),
      nomeDoArquivo: z.string(),
      tamanhoEmBytes: z.number(),
    }),
  ),
});
