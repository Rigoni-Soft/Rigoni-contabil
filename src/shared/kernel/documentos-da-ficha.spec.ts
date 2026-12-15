import {
  CATEGORIAS_DE_DOCUMENTO,
  DOCUMENTO_TAMANHO_RECUSADO,
  DOCUMENTO_TIPO_RECUSADO,
  DOCUMENTO_VAZIO_RECUSADO,
  DOCUMENTOS_DA_FICHA_TAMANHO_RECUSADO,
  nomeDoArquivoDaFicha,
  podeAnexarDocumentoNaFicha,
  ROTULO_DA_CATEGORIA,
  somaDosTamanhos,
  TAMANHO_MAXIMO_DO_DOCUMENTO,
  TAMANHO_MAXIMO_DOS_DOCUMENTOS_DA_FICHA,
  validarDocumentoDaFicha,
} from "@/shared/kernel/documentos-da-ficha";

const MB = 1024 * 1024;

describe("somaDosTamanhos", () => {
  it("soma os tamanhos e dá zero sem documentos", () => {
    expect(somaDosTamanhos([])).toBe(0);
    expect(somaDosTamanhos([{ tamanhoEmBytes: 3 }, { tamanhoEmBytes: 4 }])).toBe(7);
  });
});

describe("nomeDoArquivoDaFicha", () => {
  it("tira controle e barras e apara", () => {
    expect(nomeDoArquivoDaFicha("  ../a\u0000b\\c/d.pdf \n")).toBe("..abcd.pdf");
  });

  it("corta em 255 caracteres", () => {
    expect(nomeDoArquivoDaFicha("x".repeat(400))).toHaveLength(255);
  });

  it("nome vazio vira 'arquivo'", () => {
    expect(nomeDoArquivoDaFicha(" \u0001 ")).toBe("arquivo");
  });
});

describe("validarDocumentoDaFicha", () => {
  it.each([
    ["application/pdf", "pdf"],
    ["application/msword", "doc"],
    ["application/vnd.openxmlformats-officedocument.wordprocessingml.document", "docx"],
    ["image/jpeg", "jpg"],
    ["image/png", "png"],
    ["IMAGE/PNG; charset=binary", "png"],
  ])("aceita %s", (tipo, extensao) => {
    expect(validarDocumentoDaFicha(tipo, 1024, 0)).toEqual({ extensao });
  });

  it.each(["image/webp", "application/zip", "text/plain", "application/vnd.ms-excel", ""])(
    "recusa %s",
    (tipo) => {
      expect(validarDocumentoDaFicha(tipo, 1024, 0)).toEqual({ erro: DOCUMENTO_TIPO_RECUSADO });
    },
  );

  it("recusa arquivo vazio e acima de 10 MB, mas aceita exatamente 10 MB", () => {
    expect(validarDocumentoDaFicha("application/pdf", 0, 0)).toEqual({
      erro: DOCUMENTO_VAZIO_RECUSADO,
    });
    expect(validarDocumentoDaFicha("application/pdf", TAMANHO_MAXIMO_DO_DOCUMENTO + 1, 0)).toEqual({
      erro: DOCUMENTO_TAMANHO_RECUSADO,
    });
    expect(validarDocumentoDaFicha("application/pdf", TAMANHO_MAXIMO_DO_DOCUMENTO, 0)).toEqual({
      extensao: "pdf",
    });
  });

  it("recusa o arquivo que estoura os 50 MB da Ficha, mas aceita o que fecha neles", () => {
    expect(validarDocumentoDaFicha("application/pdf", 2 * MB, 49 * MB)).toEqual({
      erro: DOCUMENTOS_DA_FICHA_TAMANHO_RECUSADO,
    });
    expect(
      validarDocumentoDaFicha("application/pdf", MB, TAMANHO_MAXIMO_DOS_DOCUMENTOS_DA_FICHA - MB),
    ).toEqual({ extensao: "pdf" });
  });
});

describe("podeAnexarDocumentoNaFicha", () => {
  const admin = { papel: "admin", setor: "administrativo" };
  const adm = { papel: "funcionario", setor: "administrativo" };
  const societario = { papel: "lider_setor", setor: "societario" };
  const sn = { papel: "lider_setor", setor: "simples_nacional" };

  it("o Societário anexa qualquer categoria em qualquer tipo", () => {
    for (const categoria of CATEGORIAS_DE_DOCUMENTO) {
      expect(podeAnexarDocumentoNaFicha(societario, categoria, "abertura")).toBe(true);
    }
  });

  it("o ADM e o Admin anexam só o primeiro grupo: sócios, Outros e os da empresa que já existe", () => {
    for (const ator of [admin, adm]) {
      expect(podeAnexarDocumentoNaFicha(ator, "rg_e_cpf", "abertura")).toBe(true);
      expect(podeAnexarDocumentoNaFicha(ator, "outros", "baixa")).toBe(true);
      expect(
        podeAnexarDocumentoNaFicha(ator, "documento_de_mudanca_de_escritorio", "transferencia"),
      ).toBe(true);
      expect(podeAnexarDocumentoNaFicha(ator, "contrato_social", "transferencia")).toBe(true);
      expect(podeAnexarDocumentoNaFicha(ator, "cartao_cnpj", "alteracao")).toBe(true);
    }
  });

  it("o ADM e o Admin não anexam o legal, nem o contrato social da empresa nova", () => {
    for (const ator of [admin, adm]) {
      for (const categoria of [
        "alvara",
        "e_bef",
        "procuracoes",
        "codigo_do_simples",
        "ata_de_reuniao_de_diretoria",
      ] as const) {
        expect(podeAnexarDocumentoNaFicha(ator, categoria, "transferencia")).toBe(false);
      }
      expect(podeAnexarDocumentoNaFicha(ator, "contrato_social", "abertura")).toBe(false);
      expect(podeAnexarDocumentoNaFicha(ator, "cartao_cnpj", "abertura")).toBe(false);
    }
  });

  it("quem é de outro Setor não anexa nada", () => {
    expect(podeAnexarDocumentoNaFicha(sn, "outros", "abertura")).toBe(false);
  });

  it("toda categoria tem rótulo", () => {
    for (const categoria of CATEGORIAS_DE_DOCUMENTO) {
      expect(ROTULO_DA_CATEGORIA[categoria]).not.toBe("");
    }
  });
});
