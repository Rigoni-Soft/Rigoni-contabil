import { z } from "zod";

import { cnpjValido } from "@/shared/kernel/cnpj";

export const dadosDoClienteSchema = z.object({
  empresa: z.string().trim().min(1, "Empresa obrigatória"),
  cnpj: z.string().min(1, "CNPJ obrigatório").refine(cnpjValido, "CNPJ inválido"),
  email: z.union([
    z.literal(""),
    z
      .string()
      .trim()
      .max(254, "Use até 254 caracteres")
      .email("Informe um e-mail válido, como nome@empresa.com.br"),
  ]),
});

export const editarDadosDoClienteSchema = dadosDoClienteSchema.extend({ clienteId: z.guid() });

export type DadosDoClienteFormValues = z.infer<typeof dadosDoClienteSchema>;
