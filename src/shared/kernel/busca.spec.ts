import { padroesDaBusca } from "./busca";

const casa = (texto: string, padrao: string) => new RegExp(padrao, "i").test(texto);

describe("padroesDaBusca", () => {
  it("tira acento e caixa e devolve um padrão por palavra", () => {
    expect(padroesDaBusca("  João   da CONCEIÇÃO ")).toEqual(["joao", "da", "conceicao"]);
  });

  it("troca traço, apóstrofo e aspas tipográficos como o unaccent do banco", () => {
    expect(padroesDaBusca("a—b c–d e’f “g”")).toEqual(["a-b", "c-d", "e'f", '"g"']);
  });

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
