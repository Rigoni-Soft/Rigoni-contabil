import type { AtorDoAcesso } from "@/shared/kernel/acesso-ao-cliente";
import {
  ANEXO_TAMANHO_MAXIMO,
  ANEXO_TAMANHO_RECUSADO,
  normalizarMime,
} from "@/shared/kernel/anexo";
import { PAPEL_ADMIN } from "@/shared/kernel/papeis";
import { SETOR_ADM, SETOR_SOCIETARIO } from "@/shared/kernel/setores";

export const COMO_O_ADM = { papel: "funcionario", setor: SETOR_ADM };

export const CATEGORIAS_DA_EMPRESA = [
  "contrato_social",
  "alteracoes_contratuais",
  "cartao_cnpj",
  "alvara",
  "e_bef",
  "procuracoes",
  "contrato_de_prestacao",
  "receita_estadual",
  "termo_de_deferimento",
  "codigo_do_simples",
  "ata_de_reuniao_de_diretoria",
  "documento_de_mudanca_de_escritorio",
] as const;

export const CATEGORIAS_DO_SOCIO = [
  "rg_e_cpf",
  "certidao_de_casamento",
  "titulo_de_eleitor",
  "comprovante_de_residencia",
  "cnh",
] as const;

export const CATEGORIA_OUTROS = "outros";

export const CATEGORIAS_DE_DOCUMENTO = [
  ...CATEGORIAS_DA_EMPRESA,
  ...CATEGORIAS_DO_SOCIO,
  CATEGORIA_OUTROS,
] as const;

export type CategoriaDeDocumento = (typeof CATEGORIAS_DE_DOCUMENTO)[number];
type CategoriaDoSocio = (typeof CATEGORIAS_DO_SOCIO)[number];

export const ROTULO_DA_CATEGORIA: Readonly<Record<CategoriaDeDocumento, string>> = {
  contrato_social: "Contrato social",
  alteracoes_contratuais: "Alterações contratuais",
  cartao_cnpj: "Cartão CNPJ",
  alvara: "Alvará",
  e_bef: "E-BEF",
  procuracoes: "Procurações",
  contrato_de_prestacao: "Contrato de prestação de serviços",
  receita_estadual: "Receita estadual",
  termo_de_deferimento: "Termo de deferimento",
  codigo_do_simples: "Código do Simples Nacional",
  ata_de_reuniao_de_diretoria: "Ata de reunião de diretoria",
  documento_de_mudanca_de_escritorio: "Documento de mudança de escritório",
  rg_e_cpf: "RG e CPF",
  certidao_de_casamento: "Certidão de casamento",
  titulo_de_eleitor: "Título de eleitor",
  comprovante_de_residencia: "Comprovante de residência",
  cnh: "CNH",
  outros: "Outros",
};

const DA_EMPRESA_QUE_JA_EXISTE: readonly CategoriaDeDocumento[] = [
  "contrato_social",
  "alteracoes_contratuais",
  "cartao_cnpj",
  "documento_de_mudanca_de_escritorio",
];

export const TAMANHO_MAXIMO_DO_DOCUMENTO = ANEXO_TAMANHO_MAXIMO;
export const TAMANHO_MAXIMO_DOS_DOCUMENTOS_DA_FICHA = 50 * 1024 * 1024;
export const TAMANHO_MAXIMO_DO_ROTULO = 80;

const EXTENSAO_POR_TIPO_DE_DOCUMENTO: Readonly<Record<string, string>> = {
  "application/pdf": "pdf",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "image/jpeg": "jpg",
  "image/png": "png",
};

export const DOCUMENTO_TIPO_RECUSADO = "Envie PDF, DOC, DOCX, JPEG ou PNG.";
export const DOCUMENTO_VAZIO_RECUSADO = "O arquivo está vazio.";
export const DOCUMENTO_TAMANHO_RECUSADO = ANEXO_TAMANHO_RECUSADO;
export const DOCUMENTOS_DA_FICHA_TAMANHO_RECUSADO = "O formulário aceita até 50 MB de documentos.";

export function ehCategoriaDeDocumento(valor: string): valor is CategoriaDeDocumento {
  return (CATEGORIAS_DE_DOCUMENTO as readonly string[]).includes(valor);
}

export function ehCategoriaDoSocio(categoria: string): categoria is CategoriaDoSocio {
  return (CATEGORIAS_DO_SOCIO as readonly string[]).includes(categoria);
}

export const TAMANHO_MAXIMO_DO_NOME_DO_ARQUIVO = 255;

export function somaDosTamanhos(documentos: readonly { tamanhoEmBytes: number }[]): number {
  return documentos.reduce((total, documento) => total + documento.tamanhoEmBytes, 0);
}

/** Nome que o cliente informou, sem controle nem barra e no máximo 255 caracteres; vazio vira "arquivo". */
export function nomeDoArquivoDaFicha(nome: string): string {
  const limpo = nome
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F/\\]/g, "")
    .trim()
    .slice(0, TAMANHO_MAXIMO_DO_NOME_DO_ARQUIVO)
    .trim();
  return limpo === "" ? "arquivo" : limpo;
}

export function validarDocumentoDaFicha(
  tipoMime: string,
  bytes: number,
  bytesJaNaFicha: number,
): { extensao: string; erro?: undefined } | { extensao?: undefined; erro: string } {
  const extensao = EXTENSAO_POR_TIPO_DE_DOCUMENTO[normalizarMime(tipoMime)];
  if (!extensao) return { erro: DOCUMENTO_TIPO_RECUSADO };
  if (bytes === 0) return { erro: DOCUMENTO_VAZIO_RECUSADO };
  if (bytes > TAMANHO_MAXIMO_DO_DOCUMENTO) return { erro: DOCUMENTO_TAMANHO_RECUSADO };
  if (bytesJaNaFicha + bytes > TAMANHO_MAXIMO_DOS_DOCUMENTOS_DA_FICHA) {
    return { erro: DOCUMENTOS_DA_FICHA_TAMANHO_RECUSADO };
  }
  return { extensao };
}

export function podeAnexarDocumentoNaFicha(
  ator: AtorDoAcesso,
  categoria: CategoriaDeDocumento,
  tipoDeFicha: string,
): boolean {
  if (ator.setor === SETOR_SOCIETARIO) return true;
  if (ator.papel !== PAPEL_ADMIN && ator.setor !== SETOR_ADM) return false;
  if (ehCategoriaDoSocio(categoria) || categoria === CATEGORIA_OUTROS) return true;
  return DA_EMPRESA_QUE_JA_EXISTE.includes(categoria) && tipoDeFicha !== "abertura";
}
