import { diferencasDaAlteracao } from "./diferenca-da-alteracao.service";

const ATUAL = {
  empresa: {
    razaoSocial: ["Padaria Ltda"],
    cnpj: "11222333000181",
    regime: "mei",
    email: "a@a.test",
  },
  endereco: { cep: "85800000", cidade: "Cascavel", uf: "PR" },
  atividade: { atividades: [{ cnae: "1091102", descricao: "Padaria", principal: true }] },
  socios: { socios: [{ nome: "Ana", participacao: 100, administrador: true }] },
  valores: { honorariosMensais: 850 },
};

describe("diferencasDaAlteracao", () => {
  it("sem mudança não há diferença", () => {
    expect(diferencasDaAlteracao(ATUAL, JSON.parse(JSON.stringify(ATUAL)))).toEqual([]);
  });

  it("lista só os campos que mudaram, com o atual e o proposto", () => {
    const proposto = {
      ...ATUAL,
      empresa: { ...ATUAL.empresa, razaoSocial: ["Padaria Nova Ltda"], email: "b@a.test" },
      endereco: { ...ATUAL.endereco, cidade: "Foz" },
    };

    expect(diferencasDaAlteracao(ATUAL, proposto)).toEqual([
      {
        chave: "empresa.razaoSocial",
        rotulo: "Razão social",
        atual: "Padaria Ltda",
        proposto: "Padaria Nova Ltda",
      },
      { chave: "empresa.email", rotulo: "E-mail", atual: "a@a.test", proposto: "b@a.test" },
      { chave: "endereco.cidade", rotulo: "Cidade", atual: "Cascavel", proposto: "Foz" },
    ]);
  });

  it("compara atividades e sócios como lista, sem depender da ordem", () => {
    const igual = {
      ...ATUAL,
      socios: { socios: [{ nome: "Ana", participacao: 100, administrador: true }] },
    };
    const mudou = {
      ...ATUAL,
      socios: {
        socios: [
          { nome: "Ana", participacao: 50 },
          { nome: "Beto", participacao: 50 },
        ],
      },
      atividade: { atividades: [] },
    };

    expect(diferencasDaAlteracao(ATUAL, igual)).toEqual([]);
    expect(diferencasDaAlteracao(ATUAL, mudou).map((c) => c.chave)).toEqual([
      "atividade.atividades",
      "socios.socios",
    ]);
  });

  it("valores só se comparam quando o ator os vê", () => {
    const proposto = { ...ATUAL, valores: { honorariosMensais: 900 } };
    const semValores = { ...ATUAL, valores: undefined } as never;

    expect(diferencasDaAlteracao(ATUAL, proposto)).toEqual([
      {
        chave: "valores.honorariosMensais",
        rotulo: "Honorários mensais",
        atual: "850",
        proposto: "900",
      },
    ]);
    expect(diferencasDaAlteracao(semValores, proposto)).toEqual([]);
  });

  it("passo que a Ficha não traz não é diferença", () => {
    expect(diferencasDaAlteracao(ATUAL, { empresa: ATUAL.empresa })).toEqual([]);
  });
});
