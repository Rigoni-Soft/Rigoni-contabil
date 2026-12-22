import { pendenciasParaConfirmar } from "./requisitos-para-confirmar.service";

const ATIVIDADE = {
  cnae: "6201501",
  descricao: "Desenvolvimento de programas",
  regimePossivel: "simples_nacional",
  anexos: ["V"],
  elegivelFatorR: true,
  principal: true,
};

const COMPLETO = {
  empresa: { razaoSocial: ["Padaria Boa LTDA"], data: "2026-12-01", regime: "simples_nacional" },
  atividade: { atividades: [ATIVIDADE] },
  socios: { socios: [{ nome: "Ana", tipo: "pf", identificacao: "52998224725" }] },
  contatos: { contatos: [{ nome: "Ana", telefone: "(45) 99832-4311" }] },
};

describe("pendenciasParaConfirmar", () => {
  it("abertura completa não tem pendência", () => {
    expect(pendenciasParaConfirmar("abertura", COMPLETO)).toEqual([]);
  });

  it("o tipo alteração não cobra nada e a baixa cobra data de fim e motivo", () => {
    expect(pendenciasParaConfirmar("alteracao", {})).toEqual([]);
    expect(pendenciasParaConfirmar("baixa", {})).toHaveLength(2);
    expect(
      pendenciasParaConfirmar("baixa", { baixa: { dataDeFim: "2027-01-31", motivo: "Encerrou" } }),
    ).toEqual([]);
  });

  it("abertura vazia cobra os mínimos, a atividade principal e o sócio", () => {
    expect(pendenciasParaConfirmar("abertura", {})).toEqual([
      "Informe o nome da empresa.",
      "Informe a data.",
      "Informe o Regime.",
      "Informe a atividade principal.",
      "Informe ao menos um sócio.",
    ]);
  });

  it("transferência cobra os mínimos dela, o nome, o Regime, a atividade e o sócio", () => {
    expect(pendenciasParaConfirmar("transferencia", {})).toEqual([
      "Informe um CNPJ válido.",
      expect.stringContaining("Informe o escritório antigo"),
      "Informe a data de início da responsabilidade.",
      "Informe o nome da empresa.",
      "Informe o Regime.",
      "Informe a atividade principal.",
      "Informe ao menos um sócio.",
    ]);
  });

  it("transferência completa não tem pendência, sem exigir a data da abertura", () => {
    const empresa = {
      razaoSocial: ["Padaria Boa LTDA"],
      regime: "simples_nacional",
      cnpj: "04252011000110",
      escritorioAntigo: "Contábil Antiga",
      dataDeInicio: "2027-01-10",
    };

    expect(pendenciasParaConfirmar("transferencia", { ...COMPLETO, empresa })).toEqual([]);
  });

  it("atividade sem a marca de principal continua pendente", () => {
    const passos = { ...COMPLETO, atividade: { atividades: [{ ...ATIVIDADE, principal: false }] } };

    expect(pendenciasParaConfirmar("abertura", passos)).toEqual(["Informe a atividade principal."]);
  });

  it("cobra e-mail da empresa inválido", () => {
    const passos = { ...COMPLETO, empresa: { ...COMPLETO.empresa, email: "sem-arroba" } };

    expect(pendenciasParaConfirmar("abertura", passos)).toEqual([
      "O e-mail da empresa é inválido.",
    ]);
  });

  it("cobra sócio sem nome e documento inválido, por tipo de pessoa", () => {
    const socios = [
      { nome: "", tipo: "pf" },
      { nome: "Bia", tipo: "pf", identificacao: "11111111111" },
      { nome: "Cia", tipo: "pj", identificacao: "123" },
    ];

    expect(pendenciasParaConfirmar("abertura", { ...COMPLETO, socios: { socios } })).toEqual([
      "O sócio 1 precisa de nome.",
      "O CPF do sócio 2 é inválido.",
      "O CNPJ do sócio 3 é inválido.",
    ]);
  });

  it("aceita sócio PJ com CNPJ válido e sócio sem identificação", () => {
    const socios = [
      { nome: "Cia", tipo: "pj", identificacao: "11.444.777/0001-61" },
      { nome: "Davi", tipo: "pf" },
    ];

    expect(pendenciasParaConfirmar("abertura", { ...COMPLETO, socios: { socios } })).toEqual([]);
  });

  it.each([
    [{ nome: "A" }, "O contato 1 precisa de telefone ou e-mail."],
    [{ telefone: "998324311" }, "O WhatsApp do contato 1 precisa de DDD."],
    [{ email: "x@" }, "O e-mail do contato 1 é inválido."],
  ])("cobra o contato %o", (contato, mensagem) => {
    expect(
      pendenciasParaConfirmar("abertura", { ...COMPLETO, contatos: { contatos: [contato] } }),
    ).toEqual([mensagem]);
  });

  it("cobra o contato que repete o WhatsApp ou o e-mail de outro", () => {
    const contatos = [
      { telefone: "(45) 99832-4311" },
      { telefone: "45998324311" },
      { email: "A@x.com" },
      { email: "a@X.com" },
    ];

    expect(pendenciasParaConfirmar("abertura", { ...COMPLETO, contatos: { contatos } })).toEqual([
      "O contato 2 repete o WhatsApp ou o e-mail de outro.",
      "O contato 4 repete o WhatsApp ou o e-mail de outro.",
    ]);
  });

  it("ignora itens que não são objetos nas listas", () => {
    const passos = { ...COMPLETO, contatos: { contatos: ["texto", null, 3] } };

    expect(pendenciasParaConfirmar("abertura", passos)).toEqual([]);
  });
});
