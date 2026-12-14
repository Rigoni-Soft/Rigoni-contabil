import { createElement, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";

import type { DocumentoDaFichaDto } from "@/modules/fichas/application/dtos/ficha.dto";
import {
  anexarDocumentoAction,
  listarDocumentosAction,
  removerDocumentoAction,
} from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";

import { useDocumentosDaFicha } from "./use-documentos-da-ficha.hook";

jest.mock("@/modules/fichas/presentation/view-models/fichas/fichas.actions", () => ({
  anexarDocumentoAction: jest.fn(),
  listarDocumentosAction: jest.fn(),
  removerDocumentoAction: jest.fn(),
}));

const DOC: DocumentoDaFichaDto = {
  id: "d1",
  categoria: "alvara",
  socioRef: null,
  rotulo: null,
  versao: 1,
  nomeDoArquivo: "alvara.pdf",
  tipoMime: "application/pdf",
  tamanhoEmBytes: 2048,
  enviadoEm: "2026-12-10T13:00:00Z",
};
const garantirFicha = jest.fn();
const PDF = new File(["conteudo"], "contrato.pdf", { type: "application/pdf" });

function montar(parcial: Partial<Parameters<typeof useDocumentosDaFicha>[0]> = {}) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: cliente }, children);
  return renderHook(
    () =>
      useDocumentosDaFicha({
        fichaId: "f1",
        estado: "rascunho",
        socios: [{ ref: "0", nome: "Maria" }],
        garantirFicha,
        ...parcial,
      }),
    { wrapper },
  );
}

const linhaDaEmpresa = (result: ReturnType<typeof montar>["result"], chave: string) =>
  result.current.grupos[0].linhas.find((l) => l.chave === chave);

beforeEach(() => {
  garantirFicha.mockReset().mockResolvedValue("f1");
  jest
    .mocked(listarDocumentosAction)
    .mockReset()
    .mockResolvedValue({ ok: true, data: { documentos: [DOC], pendencias: [] } });
  jest
    .mocked(anexarDocumentoAction)
    .mockReset()
    .mockResolvedValue({ ok: true, data: { id: "d2", versao: 2 } });
  jest.mocked(removerDocumentoAction).mockReset().mockResolvedValue({ ok: true, data: null });
});

describe("useDocumentosDaFicha", () => {
  it("lista as categorias da empresa e as do sócio, com o anexado e as pendentes", async () => {
    const { result } = montar();

    await waitFor(() => expect(linhaDaEmpresa(result, "alvara")?.atual?.nome).toBe("alvara.pdf"));
    expect(linhaDaEmpresa(result, "contrato_social")?.atual).toBeUndefined();
    expect(result.current.grupos.map((g) => g.titulo)).toEqual(["Documentos da empresa"]);
    expect(result.current.gruposDosSocios.map((g) => g.titulo)).toEqual(["Documentos de Maria"]);
    expect(linhaDaEmpresa(result, "alvara")?.atual?.tamanho).toBe("2 KB");
  });

  it("anexar de novo a mesma categoria mostra a última versão e guarda as anteriores", async () => {
    jest.mocked(listarDocumentosAction).mockResolvedValue({
      ok: true,
      data: {
        documentos: [DOC, { ...DOC, id: "d2", versao: 2, nomeDoArquivo: "alvara-novo.pdf" }],
        pendencias: [],
      },
    });
    const { result } = montar();

    await waitFor(() => expect(linhaDaEmpresa(result, "alvara")?.atual?.versao).toBe(2));
    expect(linhaDaEmpresa(result, "alvara")?.anteriores.map((v) => v.versao)).toEqual([1]);
  });

  it("anexa mandando Ficha, categoria e arquivo, e recarrega a lista", async () => {
    const { result } = montar();
    await waitFor(() => expect(listarDocumentosAction).toHaveBeenCalledTimes(1));

    await act(async () => linhaDaEmpresa(result, "contrato_social")?.aoEscolher(PDF));

    const formulario = jest.mocked(anexarDocumentoAction).mock.calls[0][0];
    expect(formulario.get("fichaId")).toBe("f1");
    expect(formulario.get("categoria")).toBe("contrato_social");
    expect((formulario.get("arquivo") as File).name).toBe("contrato.pdf");
    await waitFor(() => expect(listarDocumentosAction).toHaveBeenCalledTimes(2));
  });

  it("documento de sócio leva a referência do sócio", async () => {
    const { result } = montar();

    await act(async () => result.current.gruposDosSocios[0].linhas[0].aoEscolher(PDF));

    const formulario = jest.mocked(anexarDocumentoAction).mock.calls[0][0];
    expect(formulario.get("categoria")).toBe("rg_e_cpf");
    expect(formulario.get("socioRef")).toBe("0");
  });

  it("Outros leva o nome dado ao documento", async () => {
    const { result } = montar();
    act(() => result.current.avulso.aoMudarRotulo("Laudo do imóvel"));

    await act(async () => result.current.avulso.aoEscolher(PDF));

    const formulario = jest.mocked(anexarDocumentoAction).mock.calls[0][0];
    expect(formulario.get("categoria")).toBe("outros");
    expect(formulario.get("rotulo")).toBe("Laudo do imóvel");
    expect(result.current.avulso.rotulo).toBe("");
  });

  it("recusa o tipo de arquivo com a mensagem, sem chamar o servidor", async () => {
    const { result } = montar();

    act(() =>
      linhaDaEmpresa(result, "contrato_social")?.aoEscolher(
        new File(["x"], "a.txt", { type: "text/plain" }),
      ),
    );

    expect(result.current.erro).toBe("Envie PDF, DOC, DOCX, JPEG ou PNG.");
    expect(anexarDocumentoAction).not.toHaveBeenCalled();
  });

  it("recusa arquivo acima de 10 MB com a mensagem", () => {
    const { result } = montar();
    const grande = new File(["x"], "grande.pdf", { type: "application/pdf" });
    Object.defineProperty(grande, "size", { value: 11 * 1024 * 1024 });

    act(() => linhaDaEmpresa(result, "contrato_social")?.aoEscolher(grande));

    expect(result.current.erro).toBe("O arquivo aceita até 10 MB.");
    expect(anexarDocumentoAction).not.toHaveBeenCalled();
  });

  it("recusa quando a Ficha passaria de 50 MB", async () => {
    jest.mocked(listarDocumentosAction).mockResolvedValue({
      ok: true,
      data: { documentos: [{ ...DOC, tamanhoEmBytes: 49 * 1024 * 1024 }], pendencias: [] },
    });
    const { result } = montar();
    await waitFor(() => expect(linhaDaEmpresa(result, "alvara")?.atual).toBeDefined());
    const arquivo = new File(["x"], "b.pdf", { type: "application/pdf" });
    Object.defineProperty(arquivo, "size", { value: 2 * 1024 * 1024 });

    act(() => linhaDaEmpresa(result, "contrato_social")?.aoEscolher(arquivo));

    expect(result.current.erro).toBe("O formulário aceita até 50 MB de documentos.");
  });

  it("falha do servidor ao anexar mostra a mensagem dele", async () => {
    jest.mocked(anexarDocumentoAction).mockResolvedValue({
      ok: false,
      error: { code: "FORBIDDEN", message: "Você não anexa este documento no formulário." },
    });
    const { result } = montar();

    await act(async () => linhaDaEmpresa(result, "contrato_social")?.aoEscolher(PDF));

    expect(result.current.erro).toBe("Você não anexa este documento no formulário.");
    expect(result.current.ocupado).toBe(false);
  });

  it("remover chama o servidor com o documento atual e some a opção depois de confirmada", async () => {
    const { result } = montar();
    await waitFor(() => expect(linhaDaEmpresa(result, "alvara")?.aoRemover).toBeDefined());

    await act(async () => linhaDaEmpresa(result, "alvara")?.aoRemover?.());

    expect(removerDocumentoAction).toHaveBeenCalledWith({ fichaId: "f1", documentoId: "d1" });

    const confirmada = montar({ estado: "confirmada" });
    await waitFor(() => expect(linhaDaEmpresa(confirmada.result, "alvara")?.atual).toBeDefined());
    expect(linhaDaEmpresa(confirmada.result, "alvara")?.aoRemover).toBeUndefined();
  });

  it("a pendência de documento vira um aviso da revisão com o nome do sócio", async () => {
    jest.mocked(listarDocumentosAction).mockResolvedValue({
      ok: true,
      data: {
        documentos: [],
        pendencias: [
          { categoria: "rg_e_cpf", socioRef: "0", socioNome: "Maria" },
          { categoria: "cartao_cnpj", socioRef: null, socioNome: null },
        ],
      },
    });
    const { result } = montar();

    await waitFor(() => expect(result.current.pendencias).toHaveLength(2));
    expect(result.current.pendencias).toEqual([
      { passoId: "documentos", rotulo: "Documentos", mensagens: ["Falta Cartão CNPJ."] },
      { passoId: "socios", rotulo: "Sócios", mensagens: ["Falta RG e CPF de Maria."] },
    ]);
  });

  it("sem Ficha ainda, não lista; ao anexar a Ficha é criada antes", async () => {
    garantirFicha.mockResolvedValue("nova");
    const { result } = montar({ fichaId: null });

    expect(listarDocumentosAction).not.toHaveBeenCalled();
    await act(async () => linhaDaEmpresa(result, "contrato_social")?.aoEscolher(PDF));

    expect(jest.mocked(anexarDocumentoAction).mock.calls[0][0].get("fichaId")).toBe("nova");
  });
});
