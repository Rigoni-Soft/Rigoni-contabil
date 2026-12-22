import { z } from "zod";

import { ESTADOS_DA_PROVIDENCIA } from "@/shared/kernel/catalogo-de-providencias";
import {
  TAMANHO_MAXIMO_DO_ESCRITORIO_QUE_ASSUME,
  TAMANHO_MAXIMO_DO_MOTIVO,
  TAMANHO_MAXIMO_DO_NOME_DO_CONTATO,
  TAMANHO_MAXIMO_DO_TELEFONE_DO_CONTATO,
} from "@/shared/kernel/minimos-da-ficha";
import { REGIMES } from "@/shared/kernel/regimes";
import { TIPOS_DE_FICHA } from "@/shared/kernel/tipos-de-ficha";

const ESTADOS_DA_FICHA = [
  "rascunho",
  "enviada",
  "em_complemento_do_adm",
  "aguardando_confirmacao",
  "confirmada",
  "concluida",
  "devolvida",
  "cancelada",
] as const;

const texto = (maximo: number) => z.string().max(maximo);
const valor = z.number().min(0).max(1_000_000_000).nullable();

const empresa = z
  .object({
    razaoSocial: z.array(texto(200)).max(3),
    data: z.union([z.literal(""), z.iso.date()]),
    regime: z.union([z.literal(""), z.enum(REGIMES)]),
    porte: texto(40),
    nomeFantasia: texto(200),
    telefone: texto(20),
    email: texto(254),
    cnpj: texto(18),
    escritorioAntigo: texto(200),
    dataDeInicio: z.union([z.literal(""), z.iso.date()]),
    dataDeFim: z.union([z.literal(""), z.iso.date()]),
    consultaEm: texto(40),
  })
  .partial();

const endereco = z
  .object({
    cep: texto(9),
    logradouro: texto(200),
    numero: texto(20),
    complemento: texto(100),
    bairro: texto(100),
    cidade: texto(100),
    uf: texto(2),
  })
  .partial();

const contatos = z
  .object({
    contatos: z
      .array(z.object({ nome: texto(120), telefone: texto(20), email: texto(254) }).partial())
      .max(20),
  })
  .partial();

const socios = z
  .object({
    socios: z
      .array(
        z
          .object({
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
  })
  .partial();

const valores = z
  .object({
    despesasDeAbertura: valor,
    honorariosMensais: valor,
    balancoAnual: valor,
    irpjAnual: valor,
  })
  .partial();

const documentos = z
  .object({
    certificadoDigital: z
      .object({ tem: z.boolean(), validade: z.union([z.literal(""), z.iso.date()]) })
      .partial(),
  })
  .partial();

const baixa = z
  .object({
    dataDeFim: z.iso.date(),
    motivo: texto(TAMANHO_MAXIMO_DO_MOTIVO),
    escritorioQueAssume: texto(TAMANHO_MAXIMO_DO_ESCRITORIO_QUE_ASSUME),
    contatoNome: texto(TAMANHO_MAXIMO_DO_NOME_DO_CONTATO),
    contatoTelefone: texto(TAMANHO_MAXIMO_DO_TELEFONE_DO_CONTATO),
  })
  .partial();

const livre = z
  .record(z.string(), z.unknown())
  .refine((dados) => JSON.stringify(dados).length <= 20_000, {
    message: "Dados grandes demais.",
  });

const doPasso = <P extends string, D extends z.ZodType>(passo: P, dados: D) =>
  z.object({ fichaId: z.guid(), passo: z.literal(passo), dados });

export const salvarPassoSchema = z.discriminatedUnion("passo", [
  doPasso("empresa", empresa),
  doPasso("baixa", baixa),
  doPasso("endereco", endereco),
  doPasso("contatos", contatos),
  doPasso("socios", socios),
  doPasso("valores", valores),
  doPasso("atividade", livre),
  doPasso("imovel", livre),
  doPasso("documentos", documentos),
]);

export const enviarFichaSchema = z.object({ fichaId: z.guid() });

export const transitarFichaSchema = z.discriminatedUnion("acao", [
  z.object({ fichaId: z.guid(), acao: z.literal("confirmar") }),
  z.object({ fichaId: z.guid(), acao: z.literal("verificar") }),
  z.object({
    fichaId: z.guid(),
    acao: z.literal("devolver"),
    motivo: texto(TAMANHO_MAXIMO_DO_MOTIVO),
  }),
  z.object({ fichaId: z.guid(), acao: z.literal("delegar"), liderId: z.guid() }),
  z.object({ fichaId: z.guid(), acao: z.literal("revogar_delegacao") }),
  z.object({
    fichaId: z.guid(),
    acao: z.literal("cancelar"),
    motivo: texto(TAMANHO_MAXIMO_DO_MOTIVO),
  }),
  z.object({
    fichaId: z.guid(),
    acao: z.literal("pedir_cancelamento"),
    justificativa: texto(TAMANHO_MAXIMO_DO_MOTIVO),
  }),
  z.object({ fichaId: z.guid(), acao: z.literal("anuir_cancelamento") }),
  z.object({
    fichaId: z.guid(),
    acao: z.literal("negar_cancelamento"),
    motivo: texto(TAMANHO_MAXIMO_DO_MOTIVO),
  }),
]);

export const concluirFichaSchema = z.object({ fichaId: z.guid(), cnpj: texto(18) });

export const criarFichaDeAlteracaoSchema = z.object({
  clienteId: z.guid(),
  reativar: z.boolean().optional(),
});

export const criarFichaDeBaixaSchema = z.object({ clienteId: z.guid() });

export const criarFichaDeTransferenciaSchema = z.object({ cnpj: texto(18) });

export const gerirLinkSchema = z.object({
  fichaId: z.guid(),
  acao: z.enum(["gerar", "revogar"]),
});

export const obterLinkSchema = z.object({ fichaId: z.guid() });

const marcaDaProvidencia = {
  chave: z.string().min(1).max(60),
  estado: z.enum(ESTADOS_DA_PROVIDENCIA),
  data: z.iso.date().nullable(),
  observacao: texto(500).nullable(),
  valor: texto(100).nullable(),
  setorDoAcesso: texto(60).nullable(),
  responsavel: texto(120).nullable(),
};

export const marcarProvidenciaDaFichaSchema = z.object({
  fichaId: z.guid(),
  ...marcaDaProvidencia,
});

export const marcarProvidenciaDoClienteSchema = z.object({
  clienteId: z.guid(),
  ...marcaDaProvidencia,
});

export const listarDelegaveisSchema = z.object({ fichaId: z.guid() });

export const listarFichasSchema = z.object({
  tipo: z.enum(TIPOS_DE_FICHA).optional(),
  estado: z.enum(ESTADOS_DA_FICHA).optional(),
});

export const consultarCepSchema = z.object({ cep: z.string().regex(/^\d{5}-?\d{3}$/) });

const cnae = z.string().regex(/^\d{7}$/);

export const buscarNaAbaSchema = z.object({ termo: z.string().max(100) });

export const atribuirAtividadeSchema = z.object({
  fichaId: z.guid(),
  cnae,
  principal: z.boolean(),
});

export const removerAtividadeSchema = z.object({ fichaId: z.guid(), cnae });

export const listarDocumentosSchema = z.object({ fichaId: z.guid() });

export const removerDocumentoSchema = z.object({ fichaId: z.guid(), documentoId: z.guid() });

export const anexarDocumentoDoClienteSchema = z.object({
  clienteId: z.guid(),
  categoria: z.string().min(1).max(64),
  socioRef: z.string().max(64).optional(),
  rotulo: z.string().max(80).optional(),
  numeroDaAlteracao: z.coerce.number().int().min(1).max(9999).optional(),
  dataDaAlteracao: z.iso.date().optional(),
  arquivo: z.instanceof(File),
});

export const linkDoDocumentoDoClienteSchema = z.object({ documentoId: z.guid() });

export const anexarDocumentoSchema = z.object({
  fichaId: z.guid(),
  categoria: z.string().min(1).max(64),
  socioRef: z.string().max(64).optional(),
  rotulo: z.string().max(80).optional(),
  arquivo: z.instanceof(File),
});
