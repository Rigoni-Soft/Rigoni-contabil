import { z } from "zod";

import { cnpjValido } from "@/shared/kernel/cnpj";
import { TAMANHO_MAXIMO_DE_EMAIL } from "@/shared/kernel/email";

const cnpjDoCliente = z
  .string({ error: "CNPJ obrigatório" })
  .min(1, "CNPJ obrigatório")
  .refine(cnpjValido, "CNPJ inválido");

const emailDoCliente = z.union([
  z.literal(""),
  z
    .string()
    .trim()
    .max(TAMANHO_MAXIMO_DE_EMAIL, `Use até ${TAMANHO_MAXIMO_DE_EMAIL} caracteres`)
    .email("Informe um e-mail válido, como nome@empresa.com.br"),
]);

export const dadosDoClienteSchema = z.object({
  empresa: z.string().trim().min(1, "Empresa obrigatória"),
  cnpj: cnpjDoCliente,
  email: emailDoCliente,
});

export const editarDadosDoClienteSchema = dadosDoClienteSchema.extend({
  clienteId: z.guid(),
  lido: z.object({ empresa: z.string(), cnpj: z.string(), email: z.string().nullable() }),
});

export type DadosDoClienteFormValues = z.infer<typeof dadosDoClienteSchema>;
