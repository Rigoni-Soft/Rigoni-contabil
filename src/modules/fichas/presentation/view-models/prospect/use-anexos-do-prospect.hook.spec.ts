import { act, renderHook } from "@testing-library/react";

import { useAnexosDoProspect } from "./use-anexos-do-prospect.hook";

const PDF = (nome = "a.pdf", tamanho = 10) => {
  const arquivo = new File(["x"], nome, { type: "application/pdf" });
  Object.defineProperty(arquivo, "size", { value: tamanho });
  return arquivo;
};

function montar(
  documentos: Parameters<typeof useAnexosDoProspect>[0]["documentos"] = [],
  tipo: "abertura" | "transferencia" = "abertura",
) {
  const recusar = jest.fn();
  const enviarArquivo = jest.fn();
  const hook = renderHook(() =>
    useAnexosDoProspect({
      tipo,
      documentos,
      socios: [{ ref: "s1", nome: "Ana" }],
      recusar,
      enviarArquivo,
    }),
  );
  return { ...hook, recusar, enviarArquivo };
}

describe("useAnexosDoProspect", () => {
  const chavesDaEmpresa = (tipo: "abertura" | "transferencia") =>
    montar([], tipo).result.current.documentosDaEmpresa.flatMap((grupo) =>
      grupo.linhas.map(({ chave }) => chave),
    );

  it("na abertura, nada da empresa é do prospect: o escritório anexa", () => {
    expect(chavesDaEmpresa("abertura")).toEqual([]);
  });

  it("na transferência, oferece só os documentos que a empresa já tem", () => {
    expect(chavesDaEmpresa("transferencia")).toEqual([
      "contrato_social",
      "alteracoes_contratuais",
      "cartao_cnpj",
      "documento_de_mudanca_de_escritorio",
    ]);
  });

  it("o rótulo do documento avulso é do hook e é aparado ao enviar", () => {
    const { result, enviarArquivo } = montar();

    act(() => result.current.avulso.aoMudarRotulo("  Procuração  "));
    act(() => result.current.avulso.aoEscolher(PDF()));

    expect(enviarArquivo).toHaveBeenCalledWith(
      expect.objectContaining({ categoria: "outros", rotulo: "Procuração" }),
    );
    expect(result.current.avulso.rotulo).toBe("");
  });

  it("sem rótulo, o avulso segue sem o campo rotulo", () => {
    const { result, enviarArquivo } = montar();

    act(() => result.current.avulso.aoEscolher(PDF()));

    expect(enviarArquivo.mock.calls[0][0]).not.toHaveProperty("rotulo");
  });

  it("recusa o arquivo de tipo não aceito, sem enviar", () => {
    const { result, recusar, enviarArquivo } = montar();

    act(() => result.current.avulso.aoEscolher(new File(["x"], "a.exe", { type: "text/x-exe" })));

    expect(recusar).toHaveBeenCalledTimes(1);
    expect(enviarArquivo).not.toHaveBeenCalled();
  });

  it("conta o que já está na Ficha no limite de tamanho", () => {
    const { result, recusar, enviarArquivo } = montar([
      {
        categoria: "contrato_social",
        socioRef: null,
        rotulo: null,
        versao: 1,
        tamanhoEmBytes: 49 * 1024 * 1024,
        nomeDoArquivo: "c.pdf",
      } as never,
    ]);

    act(() => result.current.avulso.aoEscolher(PDF("b.pdf", 5 * 1024 * 1024)));

    expect(recusar).toHaveBeenCalledTimes(1);
    expect(enviarArquivo).not.toHaveBeenCalled();
  });
});
