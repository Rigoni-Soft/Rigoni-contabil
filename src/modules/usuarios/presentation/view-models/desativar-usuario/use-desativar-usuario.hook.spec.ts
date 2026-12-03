import { act, renderHook } from "@testing-library/react";

import { useDesativarUsuario } from "./use-desativar-usuario.hook";

const actionMock = jest.fn();
const refreshMock = jest.fn();

jest.mock("./desativar-usuario.actions", () => ({
  desativarUsuarioAction: (...args: unknown[]) => actionMock(...args),
}));
jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh: refreshMock }) }));
const anunciarMock = jest.fn();
jest.mock("../anuncio-da-lista/use-anuncio-da-lista.hook", () => ({
  useAnuncioDaLista: () => anunciarMock,
}));

describe("useDesativarUsuario", () => {
  beforeEach(() => {
    actionMock.mockReset();
    refreshMock.mockReset();
    anunciarMock.mockReset();
  });

  it("pedir confirmação e cancelar alterna o estado sem chamar a action", () => {
    const { result } = renderHook(() => useDesativarUsuario("u1", "Jéssica"));

    act(() => result.current.aoPedirConfirmacao());
    expect(result.current.confirmando).toBe(true);
    act(() => result.current.aoCancelar());
    expect(result.current.confirmando).toBe(false);
    expect(result.current.devolverFoco).toBe(true);
    expect(actionMock).not.toHaveBeenCalled();
  });

  it("pedir de novo depois de cancelar não deixa o botão disputar o foco com a lista", () => {
    const { result } = renderHook(() => useDesativarUsuario("u1", "Jéssica"));
    act(() => result.current.aoPedirConfirmacao());
    act(() => result.current.aoCancelar());

    act(() => result.current.aoPedirConfirmacao());

    expect(result.current.devolverFoco).toBe(false);
  });

  it("confirmar desativa e recarrega a lista", async () => {
    actionMock.mockResolvedValue({ ok: true, data: null });
    const { result } = renderHook(() => useDesativarUsuario("u1", "Jéssica"));

    await act(() => result.current.aoConfirmar());

    expect(actionMock).toHaveBeenCalledWith({ usuarioId: "u1" });
    expect(refreshMock).toHaveBeenCalled();
    expect(result.current.erro).toBeUndefined();
    expect(anunciarMock).toHaveBeenCalledWith("Desativação de Jéssica concluída.", {
      focarLista: true,
    });
  });

  it("a confirmação fica aberta até a action terminar e não repete a chamada", async () => {
    let concluir: (valor: unknown) => void = () => {};
    actionMock.mockReturnValue(new Promise((resolver) => (concluir = resolver)));
    const { result } = renderHook(() => useDesativarUsuario("u1", "Jéssica"));
    act(() => result.current.aoPedirConfirmacao());

    let emCurso: Promise<void> = Promise.resolve();
    act(() => {
      emCurso = result.current.aoConfirmar();
    });
    act(() => result.current.aoCancelar());
    await act(() => result.current.aoConfirmar());

    expect(result.current.confirmando).toBe(true);
    expect(result.current.pendente).toBe(true);
    expect(actionMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      concluir({ ok: false, error: { code: "X", message: "Falhou." } });
      await emCurso;
    });

    expect(result.current.confirmando).toBe(false);
    expect(result.current.devolverFoco).toBe(true);
  });

  it("erro da action vira mensagem e não recarrega", async () => {
    actionMock.mockResolvedValue({
      ok: false,
      error: { code: "FORBIDDEN", message: "Sem acesso." },
    });
    const { result } = renderHook(() => useDesativarUsuario("u1", "Jéssica"));

    await act(() => result.current.aoConfirmar());

    expect(result.current.erro).toBe("Sem acesso.");
    expect(refreshMock).not.toHaveBeenCalled();
    expect(anunciarMock).not.toHaveBeenCalled();
  });

  it("exceção da action vira mensagem genérica", async () => {
    actionMock.mockRejectedValue(new Error("rede"));
    const { result } = renderHook(() => useDesativarUsuario("u1", "Jéssica"));

    await act(() => result.current.aoConfirmar());

    expect(result.current.erro).toMatch(/Não foi possível desativar/);
    expect(result.current.pendente).toBe(false);
  });
});
