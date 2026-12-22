import { z } from "zod";

export const contagensDoDashboardRowSchema = z.object({
  fichasParaConcluir: z.number().int(),
  providenciasVencidas: z.number().int(),
  vencemEm7Dias: z.number().int(),
  pedidosDeCancelamentoAAnuir: z.number().int(),
});

export const paginaDeProvidenciasEmAbertoRowSchema = z.object({
  total: z.number().int(),
  pagina: z.number().int(),
  itens: z.array(
    z.object({
      origem: z.enum(["ficha", "cliente"]),
      fichaId: z.string().nullable(),
      clienteId: z.string().nullable(),
      tipo: z.string().nullable(),
      empresa: z.string(),
      cnpj: z.string().nullable(),
      vencidas: z.number().int(),
      providencias: z.array(
        z.object({
          chave: z.string(),
          nome: z.string(),
          obrigatoria: z.boolean(),
          estado: z.string(),
          prazo: z.string().nullable(),
          vencida: z.boolean().nullable(),
        }),
      ),
    }),
  ),
});
