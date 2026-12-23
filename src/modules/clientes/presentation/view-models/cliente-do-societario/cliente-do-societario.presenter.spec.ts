import { clienteParaOSocietario } from "./cliente-do-societario.presenter";

const CLIENTE = { id: "c1", empresa: "Padaria Ltda", cnpj: "11222333000181" };

describe("clienteParaOSocietario", () => {
  it("formata o CNPJ e nomeia o Regime", () => {
    expect(clienteParaOSocietario({ ...CLIENTE, regime: "simples_nacional" })).toEqual({
      empresa: "Padaria Ltda",
      cnpj: "11.222.333/0001-81",
      regime: "Simples Nacional",
    });
  });

  it("mostra o Regime sem rótulo como veio", () => {
    expect(clienteParaOSocietario({ ...CLIENTE, regime: "outro" }).regime).toBe("outro");
  });
});
