import type { ConsultaDeCnpjDto } from "@/modules/fichas/application/dtos/ficha.dto";

import { mesclarSugestoes, passosSugeridosPelaConsulta } from "./sugestoes-da-consulta.mapper";

const CONSULTA: ConsultaDeCnpjDto = {
  cnpj: "11222333000181",
  razaoSocial: " Padaria Boa LTDA ",
  nomeFantasia: "Padaria Boa",
  porte: "ME",
  situacaoCadastral: "ATIVA",
  dataDeAbertura: "2018-03-01",
  telefone: null,
  email: "contato@padaria.test",
  endereco: {
    cep: "85.800-000",
    logradouro: "Rua das Flores",
    numero: "10",
    complemento: "",
    bairro: "Centro",
    cidade: "Cascavel",
    uf: "PR",
  },
  atividadePrincipal: null,
  atividadesSecundarias: [],
  nomesDosSocios: [],
  inscricaoEstadual: null,
  consultadoEm: "2026-12-15T10:00:00Z",
};

describe("passosSugeridosPelaConsulta", () => {
  it("transforma a consulta nos campos da empresa e do endereço, sem os vazios", () => {
    const { empresa, endereco } = passosSugeridosPelaConsulta(CONSULTA);

    expect(empresa).toEqual({
      razaoSocial: ["Padaria Boa LTDA"],
      nomeFantasia: "Padaria Boa",
      porte: "ME",
      email: "contato@padaria.test",
    });
    expect(endereco).toEqual({
      cep: "85800000",
      logradouro: "Rua das Flores",
      numero: "10",
      bairro: "Centro",
      cidade: "Cascavel",
      uf: "PR",
    });
  });
});

describe("mesclarSugestoes", () => {
  it("preenche o que falta e mantém o que a pessoa já informou", () => {
    const atual = { cnpj: "11222333000181", nomeFantasia: "Meu nome", porte: " ", razaoSocial: [] };

    const mesclado = mesclarSugestoes(atual, passosSugeridosPelaConsulta(CONSULTA).empresa);

    expect(mesclado).toMatchObject({
      cnpj: "11222333000181",
      nomeFantasia: "Meu nome",
      porte: "ME",
      razaoSocial: ["Padaria Boa LTDA"],
    });
  });

  it("sem passo anterior devolve só a sugestão", () => {
    expect(mesclarSugestoes(undefined, { uf: "PR" })).toEqual({ uf: "PR" });
  });
});
