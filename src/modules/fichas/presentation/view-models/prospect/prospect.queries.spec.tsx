import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";

import {
  abrirLinkDoProspectAction,
  anexarPeloLinkAction,
  buscarAtividadePeloLinkAction,
  preencherPeloLinkAction,
} from "./prospect.actions";
import {
  prospectKeys,
  useAnexarPeloLinkMutation,
  useAtividadesDoProspectQuery,
  usePreencherPeloLinkMutation,
  useRelerFichaDoProspect,
} from "./prospect.queries";

jest.mock("./prospect.actions", () => ({
  abrirLinkDoProspectAction: jest.fn(),
  anexarPeloLinkAction: jest.fn(),
  buscarAtividadePeloLinkAction: jest.fn(),
  preencherPeloLinkAction: jest.fn(),
}));

const TOKEN = "a".repeat(43);

function renderizar<T>(hook: () => T) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const montado = renderHook(hook, {
    wrapper: ({ children }) => (
      <QueryClientProvider client={cliente}>{children}</QueryClientProvider>
    ),
  });
  return { ...montado, cliente };
}

beforeEach(() => jest.resetAllMocks());

describe("useAtividadesDoProspectQuery", () => {
  it("busca pelo token e pelo termo e devolve as atividades já no formato da tela", async () => {
    jest
      .mocked(buscarAtividadePeloLinkAction)
      .mockResolvedValue({ ok: true, data: [{ cnae: "4721102", descricao: "Padaria" }] });

    const { result } = renderizar(() => useAtividadesDoProspectQuery(TOKEN, "padaria", true));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(buscarAtividadePeloLinkAction).toHaveBeenCalledWith({ token: TOKEN, termo: "padaria" });
    expect(result.current.data).toEqual([
      expect.objectContaining({
        cnae: "4721102",
        cnaeFormatado: "4721-1/02",
        descricao: "Padaria",
      }),
    ]);
  });

  it("desligada, não consulta", () => {
    renderizar(() => useAtividadesDoProspectQuery(TOKEN, "padaria", false));

    expect(buscarAtividadePeloLinkAction).not.toHaveBeenCalled();
  });

  it("a falha da action vira erro da consulta, com a mensagem", async () => {
    jest.mocked(buscarAtividadePeloLinkAction).mockResolvedValue({
      ok: false,
      error: { code: "NOT_FOUND", message: "Link indisponível." },
    });

    const { result } = renderizar(() => useAtividadesDoProspectQuery(TOKEN, "x", true));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toBe("Link indisponível.");
  });
});

describe("useRelerFichaDoProspect", () => {
  it("lê a Ficha de novo a cada chamada, sem usar o cache", async () => {
    jest.mocked(abrirLinkDoProspectAction).mockResolvedValue({
      ok: true,
      data: { situacao: "indisponivel" },
    } as never);
    const { result, cliente } = renderizar(() => useRelerFichaDoProspect(TOKEN));

    await act(async () => {
      await result.current();
      await result.current();
    });

    expect(abrirLinkDoProspectAction).toHaveBeenCalledTimes(2);
    expect(abrirLinkDoProspectAction).toHaveBeenCalledWith({ token: TOKEN });
    expect(cliente.getQueryData(prospectKeys.ficha(TOKEN))).toBeDefined();
  });
});

describe("mutations do prospect", () => {
  it("preencher repassa a entrada à action", async () => {
    jest.mocked(preencherPeloLinkAction).mockResolvedValue({ ok: true, data: null });
    const { result } = renderizar(() => usePreencherPeloLinkMutation());

    await act(() => result.current.mutateAsync({ token: TOKEN, acao: "enviar" }));

    expect(preencherPeloLinkAction).toHaveBeenCalledWith({ token: TOKEN, acao: "enviar" });
  });

  it("anexar repassa o FormData à action", async () => {
    jest.mocked(anexarPeloLinkAction).mockResolvedValue({ ok: true, data: null } as never);
    const formulario = new FormData();
    const { result } = renderizar(() => useAnexarPeloLinkMutation());

    await act(() => result.current.mutateAsync(formulario));

    expect(anexarPeloLinkAction).toHaveBeenCalledWith(formulario);
  });
});
