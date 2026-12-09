import { createElement, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";

import { useDesativarUsuario } from "./use-desativar-usuario.hook";

const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(QueryClientProvider, { client: new QueryClient() }, children);

const actionMock = jest.fn();
const contarMock = jest.fn();
const CONTAGENS = { clientesSoltos: 2, atendimentosDevolvidos: 1 };
const refreshMock = jest.fn();

jest.mock("./desativar-usuario.actions", () => ({
  desativarUsuarioAction: (...args: unknown[]) => actionMock(...args),
  contarTrabalhoDaPessoaAction: (...args: unknown[]) => contarMock(...args),
}));
jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh: refreshMock }) }));
const anunciarMock = jest.fn();
jest.mock("../anuncio-da-lista/anuncio-da-lista.context", () => ({
  useAnuncioDaLista: () => anunciarMock,
}));

describe("useDesativarUsuario", () => {
  beforeEach(() => {
    actionMock.mockReset();
    contarMock.mockReset();
    refreshMock.mockReset();
    anunciarMock.mockReset();
  });

  it("abrir busca as contagens sem desativar", async () => {
    contarMock.mockResolvedValue({ ok: true, data: CONTAGENS });
    const { result } = renderHook(() => useDesativarUsuario("u1", "Jéssica"), { wrapper });

    await act(() => result.current.aoAbrir());

    expect(contarMock).toHaveBeenCalledWith({ usuarioId: "u1" });
    expect(result.current.contagens).toEqual(CONTAGENS);
    expect(actionMock).not.toHaveBeenCalled();
  });

  it.each([
    [
      "recusa",
      () => contarMock.mockResolvedValue({ ok: false, error: { message: "Sem acesso." } }),
    ],
    ["queda", () => contarMock.mockRejectedValue(new Error("rede"))],
  ])("%s na contagem vira mensagem e deixa as contagens vazias", async (_caso, preparar) => {
    preparar();
    const { result } = renderHook(() => useDesativarUsuario("u1", "Jéssica"), { wrapper });

    await act(() => result.current.aoAbrir());

    expect(result.current.falhaNasContagens).toBeTruthy();
    expect(result.current.contagens).toBeUndefined();
  });

  it("confirmar desativa e recarrega a lista", async () => {
    actionMock.mockResolvedValue({ ok: true, data: null });
    const { result } = renderHook(() => useDesativarUsuario("u1", "Jéssica"), { wrapper });

    await act(() => result.current.aoConfirmar());

    expect(actionMock).toHaveBeenCalledWith({ usuarioId: "u1" });
    expect(refreshMock).toHaveBeenCalled();
    expect(result.current.erro).toBeUndefined();
    expect(anunciarMock).toHaveBeenCalledWith("Desativação de Jéssica concluída.", {
      focarLista: true,
    });
  });

  it("não repete a chamada enquanto a desativação está em curso", async () => {
    let concluir: (valor: unknown) => void = () => {};
    actionMock.mockReturnValue(new Promise((resolver) => (concluir = resolver)));
    const { result } = renderHook(() => useDesativarUsuario("u1", "Jéssica"), { wrapper });

    let emCurso: Promise<void> = Promise.resolve();
    act(() => {
      emCurso = result.current.aoConfirmar();
    });
    await act(() => result.current.aoConfirmar());

    expect(result.current.pendente).toBe(true);
    expect(actionMock).toHaveBeenCalledTimes(1);
    await act(async () => {
      concluir({ ok: true, data: null });
      await emCurso;
    });
  });

  it("erro da action vira mensagem e não recarrega", async () => {
    actionMock.mockResolvedValue({
      ok: false,
      error: { code: "FORBIDDEN", message: "Sem acesso." },
    });
    const { result } = renderHook(() => useDesativarUsuario("u1", "Jéssica"), { wrapper });

    await act(() => result.current.aoConfirmar());

    expect(result.current.erro).toBe("Sem acesso.");
    expect(refreshMock).not.toHaveBeenCalled();
    expect(anunciarMock).not.toHaveBeenCalled();
  });

  it("exceção da action vira mensagem genérica", async () => {
    actionMock.mockRejectedValue(new Error("rede"));
    const { result } = renderHook(() => useDesativarUsuario("u1", "Jéssica"), { wrapper });

    await act(() => result.current.aoConfirmar());

    expect(result.current.erro).toMatch(/Não foi possível desativar/);
    expect(result.current.pendente).toBe(false);
  });
});
