export const TEXTO_CURTO_MAXIMO = 120;

export const NOME_DO_ARQUIVO_MAXIMO = 255;

export const TAMANHO_MINIMO_DO_TERMO_DE_BUSCA = 3;

export const TAMANHO_MAXIMO_DO_TERMO_DE_BUSCA = 80;

export const ESPERA_DO_TERMO_DE_BUSCA_MS = 300;

const MARCAS_DE_ACENTO = /\p{M}/gu;

export function semAcento(texto: string): string {
  return texto.normalize("NFD").replace(MARCAS_DE_ACENTO, "");
}

export function palavrasDaBusca(termo: string): string[] {
  return semAcento(termo).toLowerCase().split(/\s+/).filter(Boolean);
}

export function casaComTodasAsPalavras(texto: string, termo: string): boolean {
  const palavras = palavrasDaBusca(termo);
  if (palavras.length === 0) return false;
  const alvo = semAcento(texto).toLowerCase();
  return palavras.every((palavra) => alvo.includes(palavra));
}

export function contarCaracteres(texto: string): number {
  return [...texto].length;
}

const EMOJI_TAMANHO_MAXIMO = 16;

const JUNTOR_DE_EMOJI = "\\u200D";
const SELETOR_DE_VARIACAO_EMOJI = "\\uFE0F";
const KEYCAP = "\\u20E3";

const EMOJI = new RegExp(
  `^[\\p{Extended_Pictographic}\\p{Regional_Indicator}\\p{Emoji_Modifier}${JUNTOR_DE_EMOJI}${SELETOR_DE_VARIACAO_EMOJI}${KEYCAP}#*0-9]+$`,
  "u",
);
const TEM_PICTOGRAMA = new RegExp(
  `[\\p{Extended_Pictographic}\\p{Regional_Indicator}${KEYCAP}]`,
  "u",
);

export function emojiValido(texto: string): boolean {
  return (
    texto.length > 0 &&
    texto.length <= EMOJI_TAMANHO_MAXIMO &&
    EMOJI.test(texto) &&
    TEM_PICTOGRAMA.test(texto)
  );
}

export function juntar(partes: (string | false | null | undefined)[]): string {
  return partes.filter(Boolean).join(" · ");
}
