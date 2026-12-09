import { ehServicoDoCliente, rotuloDoServico, SERVICOS_DO_CLIENTE } from "./servicos-do-cliente";

describe("catálogo de serviços do cliente", () => {
  it("traz os serviços na ordem da tela, com id e rótulo", () => {
    expect(SERVICOS_DO_CLIENTE).toEqual([
      { id: "das", rotulo: "Guia de imposto" },
      { id: "parcelamento", rotulo: "Guia de parcelamento" },
      { id: "cnd", rotulo: "CND" },
    ]);
  });

  it("reconhece só os serviços do catálogo e dá o rótulo de cada um", () => {
    expect(["das", "cnd", "contrato", "constructor"].map(ehServicoDoCliente)).toEqual([
      true,
      true,
      false,
      false,
    ]);
    expect(rotuloDoServico("parcelamento")).toBe("Guia de parcelamento");
  });
});
