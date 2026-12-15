import type { DocumentoDoClienteDto } from "@/modules/fichas/application/dtos/ficha.dto";

import { documentosDoCliente } from "./documentos-do-cliente.presenter";

const doc = (parcial: Partial<DocumentoDoClienteDto>): DocumentoDoClienteDto => ({
  id: "d1",
  categoria: "alvara",
  socioRef: null,
  rotulo: null,
  versao: 1,
  nomeDoArquivo: "alvara.pdf",
  tipoMime: "application/pdf",
  tamanhoEmBytes: 2048,
  enviadoEm: "2026-12-15T13:00:00.000Z",
  ...parcial,
});

const acoes = () => ({ anexar: jest.fn(), abrir: jest.fn() });
const TODAS = ["alvara", "contrato_social", "rg_e_cpf", "outros"];

describe("documentosDoCliente", () => {
  it("o Societário vê as categorias da empresa, mesmo as sem documento, com o botão de anexar", () => {
    const { grupos } = documentosDoCliente([], [], TODAS, acoes());

    const linhas = grupos.flatMap((g) => g.linhas);
    expect(linhas.find((l) => l.chave === "alvara")).toMatchObject({ semAnexar: false });
  });

  it("quem só lê vê só o que existe e sem o botão de anexar", () => {
    const { grupos, podeAnexarOutros } = documentosDoCliente(
      [doc({ categoria: "contrato_social", id: "d2" })],
      [],
      [],
      acoes(),
    );

    const linhas = grupos.flatMap((g) => g.linhas);
    expect(linhas.map((l) => l.chave)).toEqual(["contrato_social"]);
    expect(linhas[0]).toMatchObject({ semAnexar: true });
    expect(podeAnexarOutros).toBe(false);
  });

  it("as versões ficam na mesma linha: a última é a atual e as outras, o histórico", () => {
    const { grupos } = documentosDoCliente(
      [doc({ id: "a", versao: 1 }), doc({ id: "b", versao: 2 })],
      [],
      TODAS,
      acoes(),
    );

    const linha = grupos.flatMap((g) => g.linhas).find((l) => l.chave === "alvara");
    expect(linha?.atual?.versao).toBe(2);
    expect(linha?.anteriores.map((a) => a.versao)).toEqual([1]);
  });

  it("anexar e abrir chamam as ações com a categoria e o id da versão atual", () => {
    const a = acoes();
    const { grupos } = documentosDoCliente([doc({ id: "b", versao: 2 })], [], TODAS, a);
    const linha = grupos.flatMap((g) => g.linhas).find((l) => l.chave === "alvara");
    const arquivo = new File(["x"], "n.pdf", { type: "application/pdf" });

    linha?.aoEscolher(arquivo);
    linha?.aoAbrir?.();

    expect(a.anexar).toHaveBeenCalledWith("alvara", arquivo);
    expect(a.abrir).toHaveBeenCalledWith("b");
  });

  it("sócios e Outros aparecem só com documento ou quando podem ser anexados", () => {
    const { grupos } = documentosDoCliente(
      [
        doc({ id: "s", categoria: "rg_e_cpf", socioRef: "s1", nomeDoArquivo: "rg.pdf" }),
        doc({ id: "o", categoria: "outros", rotulo: "Foto da fachada" }),
      ],
      [{ ref: "s1", nome: "Ana" }],
      TODAS,
      acoes(),
    );

    expect(grupos.map((g) => g.titulo)).toEqual(
      expect.arrayContaining(["Documentos de Ana", "Outros"]),
    );
  });
});
