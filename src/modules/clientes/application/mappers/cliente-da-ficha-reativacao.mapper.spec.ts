import { clienteDaFichaDeAlteracao } from "./cliente-da-ficha.mapper";

const PASSOS = {
  empresa: { razaoSocial: ["Padaria Ltda"], regime: "mei", dataDeFim: "2026-12-31" },
};

describe("reativação pela Ficha de alteração", () => {
  it("o fim da responsabilidade que a Ficha mantém segue nos dados", () => {
    const dados = clienteDaFichaDeAlteracao(PASSOS, "11222333000181", () => "id");

    expect(dados.dataFimResponsabilidade).toBe("2026-12-31");
  });

  it.each(["", "  ", undefined])("o fim apagado (%j) limpa a data", (apagado) => {
    const passos = { empresa: { ...PASSOS.empresa, dataDeFim: apagado } };

    const dados = clienteDaFichaDeAlteracao(passos, "11222333000181", () => "id");

    expect(dados.dataFimResponsabilidade).toBeNull();
  });
});
