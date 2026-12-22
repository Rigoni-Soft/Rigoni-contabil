import { z } from "zod";

export const passoRowSchema = z.object({
  passo: z.string(),
  dados: z.record(z.string(), z.unknown()),
});

export const fichaRowSchema = z.object({
  id: z.string(),
  tipo: z.string(),
  estado: z.string(),
  verificada_em: z.string().nullable(),
  criada_por: z.string(),
  preenchida_por: z.array(z.string()),
  delegado_id: z.string().nullable(),
  com_o_prospect: z.boolean(),
  prospect_nome: z.string().nullable(),
  prospect_contato: z.string().nullable(),
  cliente_id: z.string().nullable(),
  ficha_passos: z.array(passoRowSchema),
  ficha_pedidos_de_cancelamento: z.array(
    z.object({
      pedido_por: z.string(),
      justificativa: z.string(),
      pedido_em: z.string(),
      decisao: z.string(),
    }),
  ),
});

export const resumoRowSchema = z.object({
  id: z.string(),
  tipo: z.string(),
  estado: z.string(),
  verificada_em: z.string().nullable(),
  criada_em: z.string(),
  atualizada_em: z.string(),
  ficha_passos: z.array(passoRowSchema),
});

export const delegavelRowSchema = z.object({ id: z.string(), nome: z.string(), setor: z.string() });

export const linkDaFichaRowSchema = z.object({
  expira_em: z.string(),
  revogado_em: z.string().nullable(),
  token_hash: z.string(),
  semente: z.string().nullable(),
});

export const eventoRowSchema = z.object({
  id: z.string(),
  evento: z.string(),
  ator_nome: z.string(),
  motivo: z.string().nullable(),
  envolvido_nome: z.string().nullable(),
  criado_em: z.string(),
});
