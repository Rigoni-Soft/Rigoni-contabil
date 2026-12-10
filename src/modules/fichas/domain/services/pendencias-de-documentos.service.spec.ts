import {
  pendenciasDeDocumentos,
  sociosDoPasso,
} from "@/modules/fichas/domain/services/pendencias-de-documentos.service";

const MARIA = { ref: "s-1", nome: "Maria" };
const JOAO = { ref: "s-2", nome: "João" };
const doSocio = (categoria: string, socioRef: string) => ({ categoria, socioRef, rotulo: null });
const daEmpresa = (categoria: string) => ({ categoria, socioRef: null, rotulo: null });

describe("pendenciasDeDocumentos", () => {
  it("na abertura, pede RG e CPF e comprovante de residência de cada sócio", () => {
    const pendencias = pendenciasDeDocumentos("abertura", [MARIA, JOAO], []);

    expect(pendencias.map((p) => [p.categoria, p.socioNome])).toEqual([
      ["rg_e_cpf", "Maria"],
      ["comprovante_de_residencia", "Maria"],
      ["rg_e_cpf", "João"],
      ["comprovante_de_residencia", "João"],
    ]);
  });

  it("na transferência, pede os da empresa e o RG e CPF de cada sócio", () => {
    const pendencias = pendenciasDeDocumentos("transferencia", [MARIA], []);

    expect(pendencias.map((p) => p.categoria)).toEqual([
      "contrato_social",
      "cartao_cnpj",
      "documento_de_mudanca_de_escritorio",
      "rg_e_cpf",
    ]);
  });

  it("o que já foi anexado, de qualquer versão, deixa de ser pendência", () => {
    const pendencias = pendenciasDeDocumentos(
      "transferencia",
      [MARIA, JOAO],
      [daEmpresa("contrato_social"), daEmpresa("contrato_social"), doSocio("rg_e_cpf", "s-1")],
    );

    expect(pendencias.map((p) => [p.categoria, p.socioRef])).toEqual([
      ["cartao_cnpj", null],
      ["documento_de_mudanca_de_escritorio", null],
      ["rg_e_cpf", "s-2"],
    ]);
  });

  it("o documento de um sócio não cobre o do outro", () => {
    const pendencias = pendenciasDeDocumentos(
      "transferencia",
      [MARIA, JOAO],
      [doSocio("rg_e_cpf", "s-1")],
    );

    expect(pendencias.filter((p) => p.categoria === "rg_e_cpf").map((p) => p.socioRef)).toEqual([
      "s-2",
    ]);
  });

  it("alteração, baixa e tipo desconhecido não pedem nada", () => {
    for (const tipo of ["alteracao", "baixa", "outro"]) {
      expect(pendenciasDeDocumentos(tipo, [MARIA], [])).toEqual([]);
    }
  });
});

describe("sociosDoPasso", () => {
  it("usa o id do sócio, ou a posição quando ele não tem, e dá nome ao sem nome", () => {
    expect(sociosDoPasso({ socios: [{ id: "abc", nome: " Ana " }, { nome: "" }, "lixo"] })).toEqual(
      [
        { ref: "abc", nome: "Ana" },
        { ref: "1", nome: "Sócio 2" },
        { ref: "2", nome: "Sócio 3" },
      ],
    );
  });

  it("sem passo ou sem lista de sócios, não há sócio", () => {
    expect(sociosDoPasso(undefined)).toEqual([]);
    expect(sociosDoPasso({ socios: "x" })).toEqual([]);
  });
});
