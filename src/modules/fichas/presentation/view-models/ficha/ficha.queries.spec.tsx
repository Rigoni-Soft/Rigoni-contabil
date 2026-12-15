import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";

import {
  concluirFichaAction,
  gerirLinkAction,
  listarDelegaveisAction,
  obterLinkAction,
  transitarFichaAction,
} from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";

import {
  fichaKeys,
  useConcluirFichaMutation,
  useDelegaveisQuery,
  useGerirLinkMutation,
  useLinkDaFichaQuery,
  useTransitarFichaMutation,
} from "./ficha.queries";

jest.mock("@/modules/fichas/presentation/view-models/fichas/fichas.actions", () => ({
  concluirFichaAction: jest.fn(),
  gerirLinkAction: jest.fn(),
  listarDelegaveisAction: jest.fn(),
  obterLinkAction: jest.fn(),
  transitarFichaAction: jest.fn(),
}));

function renderizar<T>(hook: () => T) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidar = jest.spyOn(cliente, "invalidateQueries");
  const montado = renderHook(hook, {
    wrapper: ({ children }) => (
      <QueryClientProvider client={cliente}>{children}</QueryClientProvider>
    ),
  });
  return { ...montado, invalidar };
}

beforeEach(() => jest.resetAllMocks());

describe("useLinkDaFichaQuery", () => {
  it("lê o link da Ficha quando ligada e com Ficha", async () => {
    jest.mocked(obterLinkAction).mockResolvedValue({ ok: true, data: null });

    const { result } = renderizar(() => useLinkDaFichaQuery("f1", true));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(obterLinkAction).toHaveBeenCalledWith({ fichaId: "f1" });
  });

  it.each([
    ["desligada", "f1", false],
    ["sem Ficha", null, true],
  ])("%s, não consulta", (_, fichaId, ligada) => {
    renderizar(() => useLinkDaFichaQuery(fichaId, ligada));

    expect(obterLinkAction).not.toHaveBeenCalled();
  });

  it("a falha da action vira erro da consulta, com a mensagem", async () => {
    jest.mocked(obterLinkAction).mockResolvedValue({
      ok: false,
      error: { code: "FORBIDDEN", message: "Sem acesso." },
    });

    const { result } = renderizar(() => useLinkDaFichaQuery("f1", true));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toBe("Sem acesso.");
  });
});

describe("useGerirLinkMutation", () => {
  it("relê o link da Ficha depois de gerar ou revogar", async () => {
    jest.mocked(gerirLinkAction).mockResolvedValue({ ok: true, data: null } as never);
    const { result, invalidar } = renderizar(() => useGerirLinkMutation());

    await act(() => result.current.mutateAsync({ fichaId: "f1", acao: "gerar" }));

    expect(gerirLinkAction).toHaveBeenCalledWith({ fichaId: "f1", acao: "gerar" });
    expect(invalidar).toHaveBeenCalledWith({ queryKey: fichaKeys.link("f1") });
  });

  it("não relê quando a action falha", async () => {
    jest.mocked(gerirLinkAction).mockResolvedValue({
      ok: false,
      error: { code: "CONFLICT", message: "Já existe um link ativo." },
    });
    const { result, invalidar } = renderizar(() => useGerirLinkMutation());

    await act(() => result.current.mutateAsync({ fichaId: "f1", acao: "gerar" }));

    expect(invalidar).not.toHaveBeenCalled();
  });
});

describe("useDelegaveisQuery", () => {
  it("lista os delegáveis quando ligada e com Ficha", async () => {
    jest.mocked(listarDelegaveisAction).mockResolvedValue({ ok: true, data: [] });

    const { result } = renderizar(() => useDelegaveisQuery("f1", true));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(listarDelegaveisAction).toHaveBeenCalledWith({ fichaId: "f1" });
  });

  it("desligada, não consulta", () => {
    renderizar(() => useDelegaveisQuery("f1", false));

    expect(listarDelegaveisAction).not.toHaveBeenCalled();
  });
});

describe("mutations da Ficha", () => {
  it("transitar repassa a entrada à action", async () => {
    jest.mocked(transitarFichaAction).mockResolvedValue({ ok: true, data: null } as never);
    const { result } = renderizar(() => useTransitarFichaMutation());

    await act(() => result.current.mutateAsync({ fichaId: "f1", acao: "confirmar" } as never));

    expect(transitarFichaAction).toHaveBeenCalledWith({ fichaId: "f1", acao: "confirmar" });
  });

  it("concluir repassa a Ficha e o CNPJ à action", async () => {
    jest.mocked(concluirFichaAction).mockResolvedValue({ ok: true, data: null } as never);
    const { result } = renderizar(() => useConcluirFichaMutation());

    await act(() => result.current.mutateAsync({ fichaId: "f1", cnpj: "11444777000161" }));

    expect(concluirFichaAction).toHaveBeenCalledWith({ fichaId: "f1", cnpj: "11444777000161" });
  });
});
