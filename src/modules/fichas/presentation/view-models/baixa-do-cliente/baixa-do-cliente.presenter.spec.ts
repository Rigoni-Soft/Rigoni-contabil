import {
  CAMPOS_VAZIOS_DA_BAIXA,
  dadosDaBaixa,
  erroDaBaixa,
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

describe("erroDaBaixa e passoDaBaixa", () => {
  const completos = {
    ...CAMPOS_VAZIOS_DA_BAIXA,
    dataDeFim: "2027-01-31",
    motivo: " Encerrou ",
    contatoTelefone: " (45) 99999-0001 ",
  };

  it("exige a data de fim e o motivo", () => {
    expect(erroDaBaixa(CAMPOS_VAZIOS_DA_BAIXA)).toBe("Informe a data de fim da responsabilidade.");
    expect(erroDaBaixa({ ...CAMPOS_VAZIOS_DA_BAIXA, dataDeFim: "2027-01-31", motivo: "  " })).toBe(
      "Escreva o motivo da baixa.",
    );
    expect(erroDaBaixa(completos)).toBeUndefined();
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
