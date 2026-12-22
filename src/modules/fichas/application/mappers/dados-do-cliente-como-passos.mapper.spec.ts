import { dadosDoClienteComoPassos } from "./dados-do-cliente-como-passos.mapper";

describe("dadosDoClienteComoPassos", () => {
  const RETRATO = {
    empresa: { razaoSocial: "Padaria Ltda", cnpj: "11222333000181", regime: "mei" },
    endereco: { cep: "85800000" },
    atividades: [{ cnae: "1091102", principal: true }],
    socios: [{ id: "s1", nome: "Ana" }],
    valores: { honorariosMensais: 850 },
  };

  it("entrega o Cliente na forma dos passos da Ficha", () => {
    const lido = dadosDoClienteComoPassos("c1", RETRATO);

    expect(lido).toMatchObject({
      id: "c1",
      empresa: "Padaria Ltda",
      cnpj: "11222333000181",
      regime: "mei",
    });
    expect(lido.dados.empresa.razaoSocial).toEqual(["Padaria Ltda"]);
    expect(lido.dados.atividade).toEqual({ atividades: RETRATO.atividades });
    expect(lido.dados.socios).toEqual({ socios: RETRATO.socios });
    expect(lido.dados.valores).toEqual({ honorariosMensais: 850 });
  });

  it("sem valores no retrato, não inventa o passo", () => {
    const semValores = { ...RETRATO, valores: undefined };

    expect(dadosDoClienteComoPassos("c1", semValores).dados).not.toHaveProperty("valores");
  });

  it("retrato vazio não quebra", () => {
    expect(dadosDoClienteComoPassos("c1", null).dados.empresa.razaoSocial).toEqual([""]);
  });
});
