import { act, renderHook } from "@testing-library/react";

import {
  anexarDocumentoDoClienteAction,
  obterLinkDoDocumentoDoClienteAction,
} from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";

import { useDocumentosDoCliente } from "./use-documentos-do-cliente.hook";

const refresh = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
jest.mock("@/modules/fichas/presentation/view-models/fichas/fichas.actions", () => ({
  anexarDocumentoDoClienteAction: jest.fn(),
  obterLinkDoDocumentoDoClienteAction: jest.fn(),
}));

const montar = () =>
  renderHook(() =>
    useDocumentosDoCliente({
      clienteId: "c1",
      documentos: [],
      socios: [],
      anexaveis: ["alvara", "outros"],
    }),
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

  it("sem o direito de anexar em Outros, não há campo de Outros", () => {
    const { result } = renderHook(() =>
      useDocumentosDoCliente({ clienteId: "c1", documentos: [], socios: [], anexaveis: [] }),
    );

    expect(result.current.avulso).toBeUndefined();
  });
});
