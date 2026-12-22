import { createElement, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";

import {
  anexarDocumentoDoClienteAction,
  obterLinkDoDocumentoDoClienteAction,
} from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";

import { useDocumentosDoCliente } from "./use-documentos-do-cliente.hook";

const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(QueryClientProvider, { client: new QueryClient() }, children);
const refresh = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
jest.mock("@/modules/fichas/presentation/view-models/fichas/fichas.actions", () => ({
  anexarDocumentoDoClienteAction: jest.fn(),
  obterLinkDoDocumentoDoClienteAction: jest.fn(),
}));

const montar = () =>
  renderHook(
    () =>
      useDocumentosDoCliente({
        clienteId: "c1",
        documentos: [],
        socios: [],
        anexaveis: ["alvara", "outros", "alteracoes_contratuais"],
        proximoNumeroDeAlteracao: 4,
        hoje: "2026-12-16",
      }),
    { wrapper },
  );
const pdf = () => new File(["x"], "a.pdf", { type: "application/pdf" });

beforeEach(() => {
  refresh.mockReset();
  jest.mocked(anexarDocumentoDoClienteAction).mockReset();
  jest.mocked(obterLinkDoDocumentoDoClienteAction).mockReset();
});

describe("useDocumentosDoCliente", () => {
  it("anexa pela action com o Cliente e a categoria e atualiza a tela", async () => {
    jest
      .mocked(anexarDocumentoDoClienteAction)
      .mockResolvedValue({ ok: true, data: { id: "d", versao: 1 } });
    const { result } = montar();
    const linha = result.current.grupos.flatMap((g) => g.linhas).find((l) => l.chave === "alvara");

    await act(async () => linha?.aoEscolher(pdf()));

    const formulario = jest.mocked(anexarDocumentoDoClienteAction).mock.calls[0][0];
    expect(formulario.get("clienteId")).toBe("c1");
    expect(formulario.get("categoria")).toBe("alvara");
    expect(refresh).toHaveBeenCalled();
  });

  it("recusa do servidor vira o erro da região e não atualiza", async () => {
    jest.mocked(anexarDocumentoDoClienteAction).mockResolvedValue({
      ok: false,
      error: { code: "FORBIDDEN", message: "Você não anexa este documento no Cliente." },
    });
    const { result } = montar();
    const linha = result.current.grupos.flatMap((g) => g.linhas).find((l) => l.chave === "alvara");

    await act(async () => linha?.aoEscolher(pdf()));

    expect(result.current.erro).toBe("Você não anexa este documento no Cliente.");
    expect(refresh).not.toHaveBeenCalled();
  });

  it("arquivo de tipo errado é recusado antes de ir ao servidor", async () => {
    const { result } = montar();
    const linha = result.current.grupos.flatMap((g) => g.linhas).find((l) => l.chave === "alvara");

    await act(async () =>
      linha?.aoEscolher(new File(["x"], "a.exe", { type: "application/x-msdownload" })),
    );

    expect(anexarDocumentoDoClienteAction).not.toHaveBeenCalled();
    expect(result.current.erro).toBeTruthy();
  });

  it("Outros usa o nome digitado e limpa o campo", async () => {
    jest
      .mocked(anexarDocumentoDoClienteAction)
      .mockResolvedValue({ ok: true, data: { id: "d", versao: 1 } });
    const { result } = montar();
    act(() => result.current.avulso?.aoMudarRotulo("Foto da fachada"));

    await act(async () => result.current.avulso?.aoEscolher(pdf()));

    const formulario = jest.mocked(anexarDocumentoDoClienteAction).mock.calls[0][0];
    expect(formulario.get("rotulo")).toBe("Foto da fachada");
    expect(result.current.avulso?.rotulo).toBe("");
  });

  it("falha ao anexar em Outros mantém o nome digitado", async () => {
    jest.mocked(anexarDocumentoDoClienteAction).mockResolvedValue({
      ok: false,
      error: { code: "UNEXPECTED", message: "Falhou." },
    });
    const { result } = montar();
    act(() => result.current.avulso?.aoMudarRotulo("Foto da fachada"));

    await act(async () => result.current.avulso?.aoEscolher(pdf()));

    expect(result.current.avulso?.rotulo).toBe("Foto da fachada");
  });

  it("a alteração contratual vai com o número sugerido e a data informada", async () => {
    jest
      .mocked(anexarDocumentoDoClienteAction)
      .mockResolvedValue({ ok: true, data: { id: "d", versao: 1 } });
    const { result } = montar();
    expect(result.current.alteracao?.numero).toBe("4");
    act(() => result.current.alteracao?.aoMudar({ data: "2026-11-30" }));

    await act(async () => result.current.alteracao?.aoEscolher(pdf()));

    const formulario = jest.mocked(anexarDocumentoDoClienteAction).mock.calls[0][0];
    expect(formulario.get("categoria")).toBe("alteracoes_contratuais");
    expect(formulario.get("numeroDaAlteracao")).toBe("4");
    expect(formulario.get("dataDaAlteracao")).toBe("2026-11-30");
    expect(result.current.alteracao?.numero).toBe("5");
  });

  it("alteração contratual sem data não vai ao servidor", async () => {
    const { result } = montar();
    act(() => result.current.alteracao?.aoMudar({ data: "" }));

    await act(async () => result.current.alteracao?.aoEscolher(pdf()));

    expect(anexarDocumentoDoClienteAction).not.toHaveBeenCalled();
    expect(result.current.erro).toBe("Informe o número e a data da alteração contratual.");
  });

  it("alteração contratual com data futura não vai ao servidor", async () => {
    const { result } = montar();
    act(() => result.current.alteracao?.aoMudar({ data: "2026-12-17" }));

    await act(async () => result.current.alteracao?.aoEscolher(pdf()));

    expect(anexarDocumentoDoClienteAction).not.toHaveBeenCalled();
    expect(result.current.erro).toBe("A data da alteração contratual não pode ser futura.");
  });

  it("anexar uma alteração antiga não rebaixa o número sugerido", async () => {
    jest
      .mocked(anexarDocumentoDoClienteAction)
      .mockResolvedValue({ ok: true, data: { id: "d", versao: 1 } });
    const { result } = montar();
    act(() => result.current.alteracao?.aoMudar({ numero: "2" }));

    await act(async () => result.current.alteracao?.aoEscolher(pdf()));

    expect(result.current.alteracao?.numero).toBe("4");
  });

  it("Outros sem nome não vai ao servidor, nem pelo teclado", async () => {
    const { result } = montar();

    await act(async () => result.current.avulso?.aoEscolher(pdf()));

    expect(anexarDocumentoDoClienteAction).not.toHaveBeenCalled();
    expect(result.current.erro).toBe("Preencha o nome do documento antes de anexar.");
  });

  it("sem o direito de anexar em Outros, não há campo de Outros", () => {
    const { result } = renderHook(
      () =>
        useDocumentosDoCliente({
          clienteId: "c1",
          documentos: [],
          socios: [],
          anexaveis: [],
          proximoNumeroDeAlteracao: null,
          hoje: "2026-12-16",
        }),
      { wrapper },
    );

    expect(result.current.avulso).toBeUndefined();
  });
});
