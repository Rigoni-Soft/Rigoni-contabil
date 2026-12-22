import {
  MENSAGEM_CNPJ_DA_TRANSFERENCIA,
  MENSAGEM_DATA,
  MENSAGEM_DATA_DE_INICIO,
  MENSAGEM_ESCRITORIO_ANTIGO,
  MENSAGEM_NOME,
  MENSAGEM_REGIME,
  pendenciasMinimasDaAbertura,
  pendenciasMinimasDaTransferencia,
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

describe("pendenciasMinimasDaTransferencia", () => {
  const completa = {
    cnpj: "04252011000110",
    escritorioAntigo: "Contábil Antiga",
    dataDeInicio: "2027-01-10",
  };

  it("sem empresa pede CNPJ, escritório antigo e data de início", () => {
    expect(pendenciasMinimasDaTransferencia({})).toEqual([
      MENSAGEM_CNPJ_DA_TRANSFERENCIA,
      MENSAGEM_ESCRITORIO_ANTIGO,
      MENSAGEM_DATA_DE_INICIO,
    ]);
  });

  it("os três preenchidos não deixam pendência, com data passada ou futura", () => {
    expect(pendenciasMinimasDaTransferencia({ empresa: completa })).toEqual([]);
    expect(
      pendenciasMinimasDaTransferencia({ empresa: { ...completa, dataDeInicio: "2020-02-29" } }),
    ).toEqual([]);
  });

  it("CNPJ inválido, escritório longo e data impossível recusam", () => {
    const empresa = {
      cnpj: "11111111111111",
      escritorioAntigo: "x".repeat(201),
      dataDeInicio: "2027-02-30",
    };

    expect(pendenciasMinimasDaTransferencia({ empresa })).toHaveLength(3);
  });

  it("escritório só com espaços não vale", () => {
    expect(
      pendenciasMinimasDaTransferencia({ empresa: { ...completa, escritorioAntigo: "  " } }),
    ).toEqual([MENSAGEM_ESCRITORIO_ANTIGO]);
  });
});
