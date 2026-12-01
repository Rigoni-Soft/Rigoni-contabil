import type { DocumentoContratual } from "@/modules/atendimento/application/ports/out/documentos-contratuais.provider";
import type { TipoGuia } from "@/modules/atendimento/application/ports/out/guias-fiscais.provider";
import {
  descreverDocumento,
  ROTULO_GUIA,
} from "@/modules/atendimento/domain/services/documento-contratual.service";
import { linhasNumeradas, paginar } from "@/modules/atendimento/domain/services/paginacao.service";

export const OPCOES_MENU: { rotulo: string; guia?: TipoGuia }[] = [
  { rotulo: "Contrato social e alterações" },
  { rotulo: ROTULO_GUIA.das, guia: "das" },
  { rotulo: ROTULO_GUIA.parcelamento, guia: "parcelamento" },
  { rotulo: "Falar com atendente" },
];

export const OPCAO_ATENDENTE = OPCOES_MENU.length;

export const GUIAS_DO_MENU = new Map(
  OPCOES_MENU.flatMap(({ guia }, i) => (guia ? [[String(i + 1), guia] as const] : [])),
);

export const SEM_AUTORIZACAO_FISCAL = `O escritório ainda não tem autorização para consultar esse documento da sua empresa. Digite *${OPCAO_ATENDENTE}* para falar com um atendente.`;

export const GUIA_INDISPONIVEL = `Não conseguimos buscar o documento agora. Tente novamente em alguns minutos ou digite *${OPCAO_ATENDENTE}* para falar com um atendente.`;

export const PERGUNTA_CLIENTE =
  "Olá! Não identificamos este número entre os contatos dos nossos clientes. Você já é cliente da Rigoni Contábil? Responda *sim* ou *não*.";

export const SIM_OU_NAO = "Responda *sim* ou *não*.";

export const PEDIR_CNPJ = "Ótimo! Informe o CNPJ da sua empresa.";

export const MAX_INVALIDOS = 3;

export const CNPJ_INVALIDO =
  "Esse CNPJ não parece válido. Confira e envie novamente (ou digite *menu*).";

export const NUMERO_AMBIGUO =
  "Seu número está cadastrado em mais de uma empresa e não conseguimos confirmar qual delas você quer consultar. Vamos te encaminhar para a nossa recepção, que já vai te atender. Aguarde um instante, por favor.";

export const SEM_CNPJ = "Não encontramos esse CNPJ entre os nossos clientes.";

export const CNPJ_NAO_ENCONTRADO = `${SEM_CNPJ} Confira e envie novamente (ou digite *menu*).`;

export const ENCAMINHANDO_PARA_RECEPCAO =
  "Vamos te encaminhar para a nossa recepção, que já vai te atender. Aguarde um instante, por favor.";

export const AVISO_RECEPCAO_CNPJ_NAO_ENCONTRADO = `${SEM_CNPJ} ${ENCAMINHANDO_PARA_RECEPCAO}`;

export const PALAVRAS_DE_PESSOA =
  "atendente|humano|recepcao|recepcionista|funcionario|(falar|conversar) com (alguem|uma pessoa|gente|o contador|a contadora)";

export const PEDIDO_DE_PESSOA = new RegExp(`\\b(${PALAVRAS_DE_PESSOA})\\b`);

export const PEDIDO_DE_ATENDENTE = new RegExp(`\\b(${PALAVRAS_DE_PESSOA}|suporte|ajuda|duvida)\\b`);

export function tirarAcentos(texto: string): string {
  return texto.normalize("NFD").replace(/\p{M}/gu, "");
}

export function pedeUmaPessoa(texto: string): boolean {
  return PEDIDO_DE_PESSOA.test(tirarAcentos(texto));
}

export const AVISO_RECEPCAO_SEM_CADASTRO = `Não encontramos você entre os contatos cadastrados. ${ENCAMINHANDO_PARA_RECEPCAO}`;

export const RESUMO_NAO_ESCOLHEU_SETOR =
  "Cliente pediu um atendente e não escolheu um setor na lista da URA (não soube qual, não quis escolher ou pediu uma pessoa).";

export const RESUMO_SETOR_INVALIDO =
  "Cliente pediu um atendente: respostas inválidas seguidas na lista de setores.";

export const RESUMO_PEDIU_ATENDENTE_NO_MENU =
  "Cliente pediu um atendente por texto no menu da URA, sem escolher um setor.";

export const ROTULO_NAO_SEI_O_SETOR = "Não sei o setor";

export const AVISO_RECEPCAO_SEM_SETOR = `Sem problema! ${ENCAMINHANDO_PARA_RECEPCAO}`;

export const RESUMO_NUMERO_AMBIGUO =
  "Número cadastrado como Contato de mais de uma empresa: confirmar com o contato qual deseja.";

export const RESUMO_PEDIU_ATENDENTE = "Contato não encontrado: o número pediu um atendente.";

export const RESUMO_NAO_E_CLIENTE = "Contato não encontrado: o número disse não ser cliente.";

export const RESUMO_RESPOSTAS_INVALIDAS = "Contato não encontrado: respostas inválidas seguidas.";

export const RESUMO_CNPJ_CADASTRADO =
  "Contato não encontrado: o número não consta nos contatos do Cliente do CNPJ informado.";

export const RESUMO_CNPJ_NOVO =
  "Contato não encontrado: o CNPJ informado não existe no sistema (provável cliente novo).";

export const PERGUNTA_TIPO =
  "O que você deseja receber?\n1 - Contrato social\n2 - Alterações\n3 - Ambos (contrato social e uma alteração)\nDigite *menu* para voltar.";

export const SEM_CONTRATO = "Não encontramos o contrato social cadastrado. Fale com o escritório.";

export const SEM_ALTERACOES =
  "Não encontramos alterações contratuais cadastradas. Fale com o escritório.";

export const LISTA_MUDOU =
  "A lista de alterações foi atualizada e a sua escolha não foi considerada. Escolha novamente:\n";

export const ALTERACOES_POR_PAGINA = 10;

export const COMANDO_MENU = "menu";

export const COMANDO_MAIS = "mais";

export const ESCOLHA_CONTRATO_E_ALTERACOES = "1";

export const ESCOLHA_NAO_SEI_O_SETOR = "0";

export type Modo = "contrato" | "alteracoes" | "ambos";

export const MODOS: Record<string, Modo> = { "1": "contrato", "2": "alteracoes", "3": "ambos" };

export function impressaoDaLista(alteracoes: DocumentoContratual[]): string {
  return cyrb53(alteracoes.map((a) => a.caminho).join("\n"));
}

export function cyrb53(texto: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (const ch of texto) {
    const codigo = ch.codePointAt(0) as number;
    h1 = Math.imul(h1 ^ codigo, 2654435761);
    h2 = Math.imul(h2 ^ codigo, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

export function listaDaPagina(alteracoes: DocumentoContratual[], numero: number): string {
  const exibida = paginar(alteracoes, numero, ALTERACOES_POR_PAGINA);
  const linhas = linhasNumeradas(exibida, descreverDocumento);
  return `Qual alteração você deseja? (página ${exibida.pagina} de ${exibida.total})\n${linhas}\nDigite *menu* para voltar.`;
}
