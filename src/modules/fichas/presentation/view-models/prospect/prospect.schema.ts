import { z } from "zod";

import { FORMATO_DO_TOKEN } from "@/shared/kernel/token-do-link";

const token = z.string().regex(FORMATO_DO_TOKEN);
const texto = (maximo: number) => z.string().max(maximo);
const cnae = z.string().regex(/^\d{7}$/);

const empresa = z
  .strictObject({
    razaoSocial: z.array(texto(200)).max(3),
    data: z.union([z.literal(""), z.iso.date()]),
    porte: texto(40),
    nomeFantasia: texto(200),
    telefone: texto(20),
    email: texto(254),
    escritorioAntigo: texto(200),
    dataDeInicio: z.union([z.literal(""), z.iso.date()]),
  })
  .partial();

const endereco = z
  .strictObject({
    cep: texto(9),
    logradouro: texto(200),
    numero: texto(20),
    complemento: texto(100),
    bairro: texto(100),
    cidade: texto(100),
    uf: texto(2),
  })
  .partial();

const contatos = z.strictObject({
  contatos: z
    .array(z.strictObject({ nome: texto(120), telefone: texto(20), email: texto(254) }).partial())
    .max(20),
});

const socios = z.strictObject({
  socios: z
    .array(
      z
        .strictObject({
          id: texto(64),
          tipo: z.enum(["pf", "pj"]),
          nome: texto(200),
          identificacao: texto(18),
          participacao: z.number().min(0).max(100).nullable(),
          administrador: z.boolean(),
        })
        .partial(),
    )
    .max(30),
});

const doPasso = <P extends string, D extends z.ZodType>(passo: P, dados: D) =>
  z.strictObject({
    token,
    acao: z.literal("salvar_passo"),
    passo: z.literal(passo),
    dados,
  });

export const preencherPeloLinkSchema = z.union([
  z.strictObject({ token, acao: z.literal("aceitar"), declaraAutorizacao: z.boolean() }),
  z.strictObject({ token, acao: z.literal("identificar"), nome: texto(120), contato: texto(120) }),
  doPasso("empresa", empresa),
  doPasso("endereco", endereco),
  doPasso("contatos", contatos),
  doPasso("socios", socios),
  z.strictObject({ token, acao: z.literal("atribuir_atividade"), cnae, principal: z.boolean() }),
  z.strictObject({ token, acao: z.literal("remover_atividade"), cnae }),
  z.strictObject({ token, acao: z.literal("enviar") }),
]);

export const abrirLinkSchema = z.object({ token });

export const buscarAtividadePeloLinkSchema = z.object({ token, termo: texto(100) });

export const anexarPeloLinkSchema = z.object({
  token,
  categoria: z.string().min(1).max(64),
  socioRef: z.string().max(64).optional(),
  rotulo: z.string().max(80).optional(),
  arquivo: z.instanceof(File),
});
