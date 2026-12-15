import { clienteDaFichaDeAbertura, clienteDaFichaDeTransferencia } from "./cliente-da-ficha.mapper";

const PASSOS = {
  empresa: {
    razaoSocial: [" Padaria Ltda ", "Outra"],
    regime: "mei",
    data: "2026-12-15",
    email: " Contato@Padaria.test ",
    porte: "",
  },
  endereco: { cep: "8580000", uf: "pr", cidade: "Cascavel" },
  socios: { socios: [{ nome: " Ana ", participacao: 60 }] },
  atividade: { atividades: [{ cnae: "1091102", principal: true }] },
  contatos: { contatos: [{ telefone: "(45) 99999-0001" }] },
};

function montar() {
  let numero = 0;
  return clienteDaFichaDeAbertura(PASSOS, "11222333000181", () => `id-${++numero}`);
}

describe("clienteDaFichaDeAbertura", () => {
  it("usa a primeira razão social e limpa e-mail, UF e CEP incompleto", () => {
    expect(montar()).toMatchObject({
      empresa: "Padaria Ltda",
      cnpj: "11222333000181",
      regime: "mei",
      email: "contato@padaria.test",
      porte: null,
      origem: "abertura",
      dataInicioResponsabilidade: "2026-12-15",
      endereco: { cep: null, uf: "PR", cidade: "Cascavel", logradouro: null },
      valores: null,
    });
  });

  it("dá id a sócio e atividade, guardando a referência dos documentos do sócio", () => {
    const dados = montar();

    expect(dados.socios).toEqual([
      {
        id: "id-1",
        ref: "0",
        tipo: "pf",
        nome: "Ana",
        identificacao: null,
        participacao: 60,
        administrador: false,
      },
    ]);
    expect(dados.atividades).toEqual([{ id: "id-2", cnae: "1091102", principal: true }]);
  });

  it("contato sem nome ganha a posição", () => {
    expect(montar().contatos).toEqual([
      { nome: "Contato 1", telefone: "(45) 99999-0001", email: null },
    ]);
  });
});

describe("clienteDaFichaDeTransferencia", () => {
  const empresa = {
    ...PASSOS.empresa,
    data: "2020-01-01",
    dataDeInicio: "2027-01-10",
    escritorioAntigo: " Contábil Antiga ",
  };

  it("grava a origem, o escritório antigo e a data de início, não a data de abertura", () => {
    const dados = clienteDaFichaDeTransferencia(
      { ...PASSOS, empresa },
      "11222333000181",
      () => "id",
    );

    expect(dados).toMatchObject({
      origem: "transferencia",
      escritorioAntigo: "Contábil Antiga",
      dataInicioResponsabilidade: "2027-01-10",
      dataFimResponsabilidade: null,
    });
  });
});
