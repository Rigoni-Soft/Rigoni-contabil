import { z } from "zod";

import { ESTADOS_DA_PROVIDENCIA } from "@/shared/kernel/catalogo-de-providencias";
import { CATEGORIAS_DE_DOCUMENTO } from "@/shared/kernel/documentos-da-ficha";
import { REGIMES } from "@/shared/kernel/regimes";

const TIPOS = ["abertura", "alteracao", "baixa", "transferencia"] as const;

export const modeloDoCatalogoSchema = z.object({
  chave: z.string(),
  nome: z.string(),
  tipos: z.array(z.enum(TIPOS)),
  regimes: z.array(z.enum(REGIMES)).nullable(),
  obrigatoria: z.boolean(),
  valor: z.enum(["protocolo", "codigo_no_sistema_contabil"]).nullable(),
  documento: z.enum(CATEGORIAS_DE_DOCUMENTO).nullable(),
  prazoDias: z.number().int().nullable(),
  prazoBase: z.literal("data_da_ficha").nullable(),
  acessoAPortal: z.boolean(),
  ordem: z.number().int(),
});

export const providenciasDaFichaRowSchema = z.object({
  catalogo_de_providencias: z.array(modeloDoCatalogoSchema).nullable(),
  ficha_providencias: z.array(
    z.object({
      chave: z.string(),
      estado: z.enum(ESTADOS_DA_PROVIDENCIA),
      data: z.string().nullable(),
      observacao: z.string().nullable(),
      valor: z.string().nullable(),
      setor_do_acesso: z.string().nullable(),
      marcado_em: z.string().nullable(),
    }),
  ),
});

export const providenciaDoClienteRowSchema = z.object({
  chave: z.string(),
  nome: z.string(),
  estado: z.enum(ESTADOS_DA_PROVIDENCIA),
  data: z.string().nullable(),
  observacao: z.string().nullable(),
  valor: z.string().nullable(),
  valor_tipo: z.string().nullable(),
  documento: z.string().nullable(),
  acesso_a_portal: z.boolean(),
  setor_do_acesso: z.string().nullable(),
  marcado_em: z.string().nullable(),
});
