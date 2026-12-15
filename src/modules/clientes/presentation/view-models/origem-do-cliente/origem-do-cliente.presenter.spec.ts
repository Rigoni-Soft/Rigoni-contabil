import { linhasDaOrigem } from "./origem-do-cliente.presenter";

describe("linhasDaOrigem", () => {
  it("transferência mostra origem, escritório antigo e início", () => {
    expect(
      linhasDaOrigem({
        origem: "transferencia",
        escritorioAntigo: "Contábil Antiga",
        dataInicioResponsabilidade: "2027-01-10",
        dataFimResponsabilidade: null,
      }),
    ).toEqual([
      { rotulo: "Origem", valor: "Transferência de outro escritório" },
      { rotulo: "Escritório antigo", valor: "Contábil Antiga" },
      { rotulo: "Início da responsabilidade", valor: "10/01/2027" },
    ]);
  });

  it("abertura não tem escritório antigo", () => {
    const linhas = linhasDaOrigem({
      origem: "abertura",
      escritorioAntigo: null,
      dataInicioResponsabilidade: "2026-12-15",
      dataFimResponsabilidade: null,
    });

    expect(linhas.map((linha) => linha.rotulo)).toEqual(["Origem", "Início da responsabilidade"]);
    expect(linhas[0].valor).toBe("Abertura pelo escritório");
  });

  it("dado que falta aparece como não informado, sem quebrar", () => {
    const linhas = linhasDaOrigem({
      origem: "transferencia",
      escritorioAntigo: null,
      dataInicioResponsabilidade: null,
      dataFimResponsabilidade: null,
    });

    expect(linhas.slice(1).map((linha) => linha.valor)).toEqual(["Não informado", "Não informado"]);
  });
});
