import type { DocumentoDaFichaDto } from "@/modules/fichas/application/dtos/ficha.dto";
import { CATEGORIAS_DA_EMPRESA, CATEGORIAS_DO_SOCIO } from "@/shared/kernel/documentos-da-ficha";

import {
  categoriasAnexaveis,
  documentosDaFicha,
  pendenciasDeDocumentos,
  sociosDoPasso,
  sociosParaDocumento,
  type AcoesDeDocumento,
} from "./documentos.presenter";

function documento(parcial: Partial<DocumentoDaFichaDto>): DocumentoDaFichaDto {
  return {
    id: "d1",
    categoria: "contrato_social",
    socioRef: null,
    rotulo: null,
    versao: 1,
    nomeDoArquivo: "contrato.pdf",
    tipoMime: "application/pdf",
    tamanhoEmBytes: 2048,
    enviadoEm: "2026-12-10T15:00:00Z",
    ...parcial,
  };
}

function acoes(parcial: Partial<AcoesDeDocumento> = {}): AcoesDeDocumento {
  return { anexar: jest.fn(), remover: jest.fn(), removivel: true, ...parcial };
}

describe("sociosDoPasso", () => {
  it("lê os sócios do passo e descarta o que não tem id e nome", () => {
    expect(
      sociosDoPasso([{ id: "a1", nome: "Ana" }, { id: "b2" }, { nome: "Sem id" }, null, "x"]),
    ).toEqual([{ ref: "a1", nome: "Ana" }]);
  });

  it.each([undefined, null, {}, "texto"])("%p não é lista de sócios", (valor) => {
    expect(sociosDoPasso(valor)).toEqual([]);
  });
});

describe("categoriasAnexaveis", () => {
  it("o Societário anexa todas e o ADM só as do primeiro grupo", () => {
    const todas = categoriasAnexaveis({ papel: "funcionario", setor: "societario" });
    const doAdm = categoriasAnexaveis({ papel: "funcionario", setor: "administrativo" });

    expect(todas).toContain("alvara");
    expect(doAdm).toEqual(expect.arrayContaining(["contrato_social", "rg_e_cpf", "outros"]));
    expect(doAdm).not.toContain("alvara");
  });

  it("quem é de outro Setor não anexa nada", () => {
    expect(categoriasAnexaveis({ papel: "lider_setor", setor: "rh" })).toEqual([]);
  });
});

describe("sociosParaDocumento", () => {
  it("usa o id do sócio como referência e dá nome ao sócio sem nome", () => {
    expect(
      sociosParaDocumento([
        { id: "a1", nome: "Ana" },
        { id: "b2", nome: "  " },
      ]),
    ).toEqual([
      { ref: "a1", nome: "Ana" },
      { ref: "b2", nome: "Sócio 2" },
    ]);
  });
});

describe("documentosDaFicha", () => {
  it("monta o grupo da empresa e, à parte, um grupo por sócio, com uma linha por categoria", () => {
    const { grupos, socios } = documentosDaFicha([], [{ ref: "0", nome: "Ana" }], acoes());

    expect(grupos.map((g) => g.titulo)).toEqual(["Documentos da empresa"]);
    expect(socios.map((g) => g.titulo)).toEqual(["Documentos de Ana"]);
    expect(grupos[0].linhas).toHaveLength(CATEGORIAS_DA_EMPRESA.length);
    expect(socios[0].linhas).toHaveLength(CATEGORIAS_DO_SOCIO.length);
    expect(grupos[0].linhas[0]).toMatchObject({ rotulo: "Contrato social", atual: undefined });
  });

  it("a última versão é a atual e as anteriores vão para o histórico, da mais antiga à mais nova", () => {
    const { grupos } = documentosDaFicha(
      [
        documento({ id: "v2", versao: 2, nomeDoArquivo: "novo.pdf", tamanhoEmBytes: 1536 }),
        documento({ id: "v1", versao: 1, nomeDoArquivo: "antigo.pdf" }),
      ],
      [],
      acoes(),
    );

    const linha = grupos[0].linhas[0];
    expect(linha.atual).toMatchObject({ id: "v2", versao: 2, nome: "novo.pdf", tamanho: "2 KB" });
    expect(linha.anteriores.map((v) => v.id)).toEqual(["v1"]);
  });

  it("formata o tamanho em B, KB e MB", () => {
    const tamanho = (bytes: number) =>
      documentosDaFicha([documento({ tamanhoEmBytes: bytes })], [], acoes()).grupos[0].linhas[0]
        .atual?.tamanho;

    expect(tamanho(512)).toBe("512 B");
    expect(tamanho(1536)).toBe("2 KB");
    expect(tamanho(1.5 * 1024 * 1024)).toBe("1,5 MB");
  });

  it("separa por sócio: o documento de um sócio não aparece na linha do outro", () => {
    const { socios } = documentosDaFicha(
      [documento({ id: "rg0", categoria: "rg_e_cpf", socioRef: "0" })],
      [
        { ref: "0", nome: "Ana" },
        { ref: "1", nome: "Bia" },
      ],
      acoes(),
    );

    const rg = (indice: number) => socios[indice].linhas.find((l) => l.rotulo === "RG e CPF");
    expect(rg(0)?.atual?.id).toBe("rg0");
    expect(rg(1)?.atual).toBeUndefined();
  });

  it("anexar entrega a categoria, o arquivo e o sócio de cada linha", () => {
    const anexar = jest.fn();
    const arquivo = new File(["x"], "a.pdf");
    const { grupos, socios } = documentosDaFicha(
      [],
      [{ ref: "0", nome: "Ana" }],
      acoes({ anexar }),
    );

    grupos[0].linhas[0].aoEscolher(arquivo);
    socios[0].linhas[0].aoEscolher(arquivo);

    expect(anexar).toHaveBeenNthCalledWith(1, "contrato_social", arquivo);
    expect(anexar).toHaveBeenNthCalledWith(2, "rg_e_cpf", arquivo, { socioRef: "0" });
  });

  it("remover só existe com documento anexado e quando a Ficha permite", () => {
    const remover = jest.fn();
    const com = documentosDaFicha([documento({ id: "v1" })], [], acoes({ remover }));

    expect(com.grupos[0].linhas[1].aoRemover).toBeUndefined();
    com.grupos[0].linhas[0].aoRemover?.();
    expect(remover).toHaveBeenCalledWith("v1");

    const bloqueado = documentosDaFicha([documento({ id: "v1" })], [], acoes({ removivel: false }));
    expect(bloqueado.grupos[0].linhas[0].aoRemover).toBeUndefined();
  });

  it("os avulsos nascem do rótulo de cada documento em Outros, sem repetir por versão", () => {
    const anexar = jest.fn();
    const arquivo = new File(["x"], "a.pdf");
    const { avulsos } = documentosDaFicha(
      [
        documento({ id: "o1", categoria: "outros", rotulo: "Laudo", versao: 1 }),
        documento({ id: "o2", categoria: "outros", rotulo: "Laudo", versao: 2 }),
        documento({ id: "o3", categoria: "outros", rotulo: null }),
      ],
      [],
      acoes({ anexar }),
    );

    expect(avulsos).toHaveLength(1);
    expect(avulsos[0]).toMatchObject({ rotulo: "Laudo" });
    expect(avulsos[0].atual?.id).toBe("o2");
    avulsos[0].aoEscolher(arquivo);
    expect(anexar).toHaveBeenCalledWith("outros", arquivo, { rotulo: "Laudo" });
  });
});

describe("pendenciaDeDocumentos", () => {
  it("sem pendência, nada a mostrar", () => {
    expect(pendenciasDeDocumentos([])).toEqual([]);
  });

  it("lista o que falta da empresa em Documentos e o de sócio em Sócios, com o nome", () => {
    expect(
      pendenciasDeDocumentos([
        { categoria: "cartao_cnpj", socioRef: null, socioNome: null },
        { categoria: "rg_e_cpf", socioRef: "0", socioNome: "Ana" },
      ]),
    ).toEqual([
      { passoId: "documentos", rotulo: "Documentos", mensagens: ["Falta Cartão CNPJ."] },
      { passoId: "socios", rotulo: "Sócios", mensagens: ["Falta RG e CPF de Ana."] },
    ]);
  });
});
