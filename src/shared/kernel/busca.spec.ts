import { padroesDaBusca } from "./busca";

const casa = (texto: string, padrao: string) => new RegExp(padrao, "i").test(texto);

describe("padroesDaBusca", () => {
  it("tira acento e caixa e devolve um padrão por palavra", () => {
    expect(padroesDaBusca("  João   da CONCEIÇÃO ")).toEqual(["joao", "da", "conceicao"]);
  });

  it("troca traço, apóstrofo e aspas tipográficos como o unaccent do banco", () => {
    expect(padroesDaBusca("a—b c–d e’f “g”")).toEqual(["a-b", "c-d", "e'f", '"g"']);
  });

  it.each(["\u2010", "\u2011", "\u2012", "\u2013", "\u2014", "\u2015", "\u2212"])(
    "troca o traço %s pelo hífen",
    (traco) => {
      expect(padroesDaBusca(`a${traco}b`)).toEqual(["a-b"]);
    },
  );

  it("não devolve padrão para termo em branco", () => {
    expect(padroesDaBusca("   ")).toEqual([]);
  });

  it.each(["%", "_", "*", ".", "\\", "(", "[", "?", "+", "|", "^", "$", "{", "}", ")", "]"])(
    "trata %s digitado como texto",
    (curinga) => {
      const [padrao] = padroesDaBusca(`a${curinga}b`);

      expect(casa(`x a${curinga}b y`, padrao)).toBe(true);
      expect(casa("x aXXb y", padrao)).toBe(false);
    },
  );
});
