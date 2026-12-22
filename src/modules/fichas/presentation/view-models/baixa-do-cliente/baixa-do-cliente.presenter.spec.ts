import {
  CAMPOS_VAZIOS_DA_BAIXA,
  baixaParaATela,
  dadosDaBaixa,
  errosDosCamposDaBaixa,
  passoDaBaixa,
  situacaoDaBaixa,
} from "./baixa-do-cliente.presenter";

describe("situacaoDaBaixa", () => {
  it.each([
    [null, "sem_baixa"],
    ["2026-12-21", "baixada"],
    ["2026-12-22", "baixada"],
    ["2026-12-23", "agendada"],
  ])("fim %j em 22/12/2026 é %s", (fim, esperada) => {
    expect(situacaoDaBaixa(fim, "2026-12-22")).toBe(esperada);
  });
});

describe("baixaParaATela", () => {
  it("sem fim, não há baixa nem data", () => {
    expect(baixaParaATela(null, "2026-12-22")).toEqual({
      situacao: "sem_baixa",
      dataDeFim: undefined,
    });
  });

  it("com fim futuro, a baixa está agendada e a data vem formatada", () => {
    expect(baixaParaATela("2027-01-31", "2026-12-22")).toEqual({
      situacao: "agendada",
      dataDeFim: "31/01/2027",
    });
  });
});

describe("erroDaBaixa e passoDaBaixa", () => {
  const completos = {
    ...CAMPOS_VAZIOS_DA_BAIXA,
    dataDeFim: "2027-01-31",
    motivo: " Encerrou ",
    contatoTelefone: " (45) 99999-0001 ",
  };

  it("exige a data de fim e o motivo", () => {
    expect(errosDosCamposDaBaixa(CAMPOS_VAZIOS_DA_BAIXA)).toEqual({
      dataDeFim: "Informe a data de fim da responsabilidade.",
      motivo: "Escreva o motivo da baixa.",
    });
    expect(
      errosDosCamposDaBaixa({ ...CAMPOS_VAZIOS_DA_BAIXA, dataDeFim: "2027-01-31", motivo: "  " }),
    ).toEqual({ motivo: "Escreva o motivo da baixa." });
    expect(errosDosCamposDaBaixa(completos)).toEqual({});
  });

  it("grava só o que foi preenchido, aparado", () => {
    expect(passoDaBaixa(completos)).toEqual({
      dataDeFim: "2027-01-31",
      motivo: "Encerrou",
      contatoTelefone: "(45) 99999-0001",
    });
  });
});

describe("dadosDaBaixa", () => {
  it("mostra a empresa, o fim por extenso e os opcionais só quando existem", () => {
    const passos = {
      empresa: { razaoSocial: ["Padaria Ltda"] },
      baixa: {
        dataDeFim: "2027-01-31",
        motivo: "Encerrou",
        contatoNome: "Ana",
        contatoTelefone: "(45) 99999-0001",
      },
    };

    expect(dadosDaBaixa(passos)).toEqual([
      { rotulo: "Empresa", valor: "Padaria Ltda" },
      { rotulo: "Fim da responsabilidade", valor: "31/01/2027" },
      { rotulo: "Motivo", valor: "Encerrou" },
      { rotulo: "Contato do escritório", valor: "Ana, (45) 99999-0001" },
    ]);
  });
});
