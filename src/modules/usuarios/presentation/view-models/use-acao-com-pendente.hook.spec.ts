import { createElement, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";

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
    expect(invalidar).toHaveBeenCalledWith({ queryKey: ["usuarios", "pessoas"] });
    expect(result.current.erro).toBeUndefined();
    expect(result.current.pendente).toBe(false);
  });

  it("erro da ação vira mensagem e não recarrega nem invalida", async () => {
    const invalidar = jest.spyOn(cliente, "invalidateQueries");
    const { result } = renderHook(() => useAcaoComPendente("falhou"), { wrapper });
    await act(() =>
      result.current.executar(async () => ({ ok: false, error: { message: "negado" } })),
    );
    expect(result.current.erro).toBe("negado");
    expect(refreshMock).not.toHaveBeenCalled();
    expect(invalidar).not.toHaveBeenCalled();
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
