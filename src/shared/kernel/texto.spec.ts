import { casaComTodasAsPalavras, contarCaracteres, emojiValido, semAcento } from "./texto";

describe("semAcento", () => {
  it("tira as marcas de acento e preserva caixa, espaços e pontuação", () => {
    expect(semAcento("  João D´Ávila, CONCEIÇÃO ")).toBe("  Joao D´Avila, CONCEICAO ");
  });
});

describe("contarCaracteres", () => {
  it("conta emoji como 1 caractere, não como 2 unidades UTF-16", () => {
    expect("😀".length).toBe(2);
    expect(contarCaracteres("😀")).toBe(1);
    expect(contarCaracteres("Oi 👍")).toBe(4);
    expect(contarCaracteres("")).toBe(0);
  });
});

describe("emojiValido", () => {
  it("aceita emoji simples, composto, com tom de pele, bandeira e keycap", () => {
    for (const e of ["👍", "❤️", "👨‍👩‍👧", "👍🏽", "🇧🇷", "1️⃣"]) expect(emojiValido(e)).toBe(true);
  });

  it("recusa vazio, texto comum, número solto e acima do limite", () => {
    for (const e of ["", "oi", "123", "a👍", "👍".repeat(9)]) expect(emojiValido(e)).toBe(false);
  });
});

describe("casaComTodasAsPalavras", () => {
  it("cada palavra do termo precisa estar no texto, em qualquer ordem, sem acento nem caixa", () => {
    expect(casaComTodasAsPalavras("Maria Conceição Silva", "silva MARIA")).toBe(true);
    expect(casaComTodasAsPalavras("Maria Conceição Silva", "conceicao")).toBe(true);
    expect(casaComTodasAsPalavras("Maria Conceição Silva", "maria souza")).toBe(false);
  });

  it("ignora acento no texto e no termo, caixa e espaços repetidos ou nas pontas", () => {
    expect(casaComTodasAsPalavras("JOÃO da Conceição", "  joao   CONCEIÇÃO ")).toBe(true);
  });

  it("tab e quebra de linha separam palavras como o espaço", () => {
    expect(casaComTodasAsPalavras("João da Conceição", "joao\tconceicao\n")).toBe(true);
  });

  it("termo vazio não casa com nada", () => {
    expect(casaComTodasAsPalavras("Maria", "   ")).toBe(false);
  });
});
