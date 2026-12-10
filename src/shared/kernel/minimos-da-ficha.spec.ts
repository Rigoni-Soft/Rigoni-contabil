import {
  MENSAGEM_DATA,
  MENSAGEM_NOME,
  MENSAGEM_REGIME,
  pendenciasMinimasDaAbertura,
} from "./minimos-da-ficha";

describe("pendenciasMinimasDaAbertura", () => {
  it("sem empresa preenchida pede nome, data e Regime", () => {
    expect(pendenciasMinimasDaAbertura({})).toEqual([
      MENSAGEM_NOME,
      MENSAGEM_DATA,
      MENSAGEM_REGIME,
    ]);
  });

  it("só a primeira opção de razão social conta, e em branco não vale", () => {
    const empresa = {
      razaoSocial: ["  ", "B Ltda"],
      data: "2026-12-15",
      regime: "simples_nacional",
    };

    expect(pendenciasMinimasDaAbertura({ empresa })).toEqual([MENSAGEM_NOME]);
  });

  it("Regime fora da lista não vale", () => {
    const empresa = { razaoSocial: ["A Ltda"], data: "2026-12-15", regime: "outro" };

    expect(pendenciasMinimasDaAbertura({ empresa })).toEqual([MENSAGEM_REGIME]);
  });

  it("nome, data e Regime válidos não deixam pendência", () => {
    const empresa = { razaoSocial: ["A Ltda"], data: "2026-12-15", regime: "simples_nacional" };

    expect(pendenciasMinimasDaAbertura({ empresa })).toEqual([]);
  });
});
