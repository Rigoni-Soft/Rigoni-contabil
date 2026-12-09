import { createElement, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";

import { pessoasKeys } from "./listar-pessoas/listar-pessoas.queries";
import { useAcaoComPendente } from "./use-acao-com-pendente.hook";

const refreshMock = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh: refreshMock }) }));

const cliente = new QueryClient();
const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(QueryClientProvider, { client: cliente }, children);

describe("useAcaoComPendente", () => {
  beforeEach(() => {
    refreshMock.mockReset();
    jest.restoreAllMocks();
  });

  it("sucesso recarrega, invalida a lista de pessoas e não deixa erro", async () => {
    const invalidar = jest.spyOn(cliente, "invalidateQueries");
    const { result } = renderHook(() => useAcaoComPendente("falhou"), { wrapper });
    await act(() => result.current.executar(async () => ({ ok: true })));
    expect(refreshMock).toHaveBeenCalled();
    expect(invalidar).toHaveBeenCalledWith({ queryKey: pessoasKeys.todas });
    expect(result.current.erro).toBeUndefined();
    expect(result.current.pendente).toBe(false);
  });

  it("erro da ação vira mensagem e não recarrega nem invalida", async () => {
    const invalidar = jest.spyOn(cliente, "invalidateQueries");
    const { result } = renderHook(() => useAcaoComPendente("falhou"), { wrapper });
    let devolvido: boolean | undefined;
    await act(async () => {
      devolvido = await result.current.executar(async () => ({
        ok: false,
        error: { code: "FORBIDDEN", message: "negado" },
      }));
    });
    expect(devolvido).toBe(false);
    expect(result.current.erro).toBe("negado");
    expect(refreshMock).not.toHaveBeenCalled();
    expect(invalidar).not.toHaveBeenCalled();
  });

  it("falha parcial mostra o erro, mas recarrega e invalida a lista, que já mudou no banco", async () => {
    const invalidar = jest.spyOn(cliente, "invalidateQueries");
    const { result } = renderHook(() => useAcaoComPendente("falhou"), { wrapper });
    let devolvido: boolean | undefined;
    await act(async () => {
      devolvido = await result.current.executar(async () => ({
        ok: false,
        error: { code: "INCONSISTENT_STATE", message: "conclusão pendente" },
      }));
    });
    expect(devolvido).toBe(false);
    expect(result.current.erro).toBe("conclusão pendente");
    expect(refreshMock).toHaveBeenCalled();
    expect(invalidar).toHaveBeenCalledWith({ queryKey: pessoasKeys.todas });
  });

  it("exceção vira a mensagem de falha e libera o pendente", async () => {
    const { result } = renderHook(() => useAcaoComPendente("falhou"), { wrapper });
    await act(() =>
      result.current.executar(async () => {
        throw new Error("x");
      }),
    );
    expect(result.current.erro).toBe("falhou");
    expect(result.current.pendente).toBe(false);
  });
});
