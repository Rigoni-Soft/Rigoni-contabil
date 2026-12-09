import { z } from "zod";

import { cnpjDoCliente, emailDoCliente } from "../criar-cliente/criar-cliente.schema";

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
