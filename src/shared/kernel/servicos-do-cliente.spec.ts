import { ehServicoDoCliente, rotuloDoServico, SERVICOS_DO_CLIENTE } from "./servicos-do-cliente";

describe("catálogo de serviços do cliente", () => {
  it("traz os serviços na ordem da tela, com rótulo, Tipo de envio e se pede tipo e mês", () => {
    expect(SERVICOS_DO_CLIENTE).toEqual([
      { id: "das", rotulo: "Guia de imposto", tipoDeEnvio: "das", pedeTipoEMes: false },
      {
        id: "parcelamento",
        rotulo: "Guia de parcelamento",
        tipoDeEnvio: "guia_parcelamento",
        pedeTipoEMes: false,
      },
      { id: "cnd", rotulo: "CND", tipoDeEnvio: null, pedeTipoEMes: false },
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
