import { createElement, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";

import { useAlterarPapel } from "./use-alterar-papel.hook";

const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(QueryClientProvider, { client: new QueryClient() }, children);

const actionMock = jest.fn();
const refreshMock = jest.fn();

jest.mock("./alterar-papel.actions", () => ({
  alterarPapelUsuarioAction: (...args: unknown[]) => actionMock(...args),
}));
jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh: refreshMock }) }));
const anunciarMock = jest.fn();
jest.mock("../anuncio-da-lista/anuncio-da-lista.context", () => ({
  useAnuncioDaLista: () => anunciarMock,
}));

describe("useAlterarPapel", () => {
  beforeEach(() => {
    actionMock.mockReset();
    refreshMock.mockReset();
    anunciarMock.mockReset();
  });

  it("Funcionário é promovido a Líder e a lista recarrega", async () => {
    actionMock.mockResolvedValue({ ok: true, data: null });
    const { result } = renderHook(() => useAlterarPapel("u1", "lider_setor", "Jéssica"), {
      wrapper,
    });

    await act(() => result.current.aoConfirmar());

    expect(actionMock).toHaveBeenCalledWith({ usuarioId: "u1", papel: "lider_setor" });
    expect(refreshMock).toHaveBeenCalled();
    expect(result.current.erro).toBeUndefined();
    expect(anunciarMock).toHaveBeenCalledWith("Jéssica agora é Líder de setor.", {
      focarLista: true,
    });
  });

  it("Líder é rebaixado a Funcionário", async () => {
    actionMock.mockResolvedValue({ ok: true, data: null });
    const { result } = renderHook(() => useAlterarPapel("u1", "funcionario", "Jéssica"), {
      wrapper,
    });

    await act(() => result.current.aoConfirmar());

    expect(actionMock).toHaveBeenCalledWith({ usuarioId: "u1", papel: "funcionario" });
    expect(anunciarMock).toHaveBeenCalledWith("Jéssica agora é Funcionário.", {
      focarLista: true,
    });
  });

  it("erro da action vira mensagem e não recarrega", async () => {
    actionMock.mockResolvedValue({
      ok: false,
      error: { code: "VALIDATION_ERROR", message: "O setor já tem Líder ativo." },
    });
    const { result } = renderHook(() => useAlterarPapel("u1", "lider_setor", "Jéssica"), {
      wrapper,
    });

    await act(() => result.current.aoConfirmar());

    expect(result.current.erro).toBe("O setor já tem Líder ativo.");
    expect(refreshMock).not.toHaveBeenCalled();
  });

  it("ignora novo clique enquanto a troca está em andamento", async () => {
    let concluir: (valor: unknown) => void = () => undefined;
    actionMock.mockReturnValue(new Promise((resolve) => (concluir = resolve)));
    const { result } = renderHook(() => useAlterarPapel("u1", "lider_setor", "Jéssica"), {
      wrapper,
    });

    let primeira: Promise<void> = Promise.resolve();
    act(() => {
      primeira = result.current.aoConfirmar();
    });
    await act(() => result.current.aoConfirmar());
    await act(async () => {
      concluir({ ok: true, data: null });
      await primeira;
    });

    expect(actionMock).toHaveBeenCalledTimes(1);
  });

  it("exceção da action vira mensagem genérica", async () => {
    actionMock.mockRejectedValue(new Error("rede"));
    const { result } = renderHook(() => useAlterarPapel("u1", "lider_setor", "Jéssica"), {
      wrapper,
    });

    await act(() => result.current.aoConfirmar());

    expect(result.current.erro).toMatch(/Não foi possível alterar/);
    expect(result.current.pendente).toBe(false);
  });
});
