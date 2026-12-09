import { act, renderHook } from "@testing-library/react";

import { ESPERA_DO_TERMO_DE_BUSCA_MS } from "@/shared/kernel/texto";

import { useTermoDeBuscaAdiado } from "./use-termo-de-busca-adiado.hook";

describe("useTermoDeBuscaAdiado", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("entrega o termo sem espaços só depois da espera", () => {
    const { result, rerender } = renderHook(({ termo }) => useTermoDeBuscaAdiado(termo), {
      initialProps: { termo: "" },
    });

    rerender({ termo: " ana " });
    expect(result.current).toBe("");

    act(() => jest.advanceTimersByTime(ESPERA_DO_TERMO_DE_BUSCA_MS));
    expect(result.current).toBe("ana");
  });

  it("só o último termo digitado dentro da espera chega", () => {
    const { result, rerender } = renderHook(({ termo }) => useTermoDeBuscaAdiado(termo), {
      initialProps: { termo: "an" },
    });

    act(() => jest.advanceTimersByTime(ESPERA_DO_TERMO_DE_BUSCA_MS - 1));
    rerender({ termo: "ana" });
    act(() => jest.advanceTimersByTime(ESPERA_DO_TERMO_DE_BUSCA_MS - 1));
    expect(result.current).toBe("");

    act(() => jest.advanceTimersByTime(1));
    expect(result.current).toBe("ana");
  });

  it("limpar o campo zera na hora, sem esperar", () => {
    const { result, rerender } = renderHook(({ termo }) => useTermoDeBuscaAdiado(termo), {
      initialProps: { termo: "ana" },
    });
    act(() => jest.advanceTimersByTime(ESPERA_DO_TERMO_DE_BUSCA_MS));
    expect(result.current).toBe("ana");

    rerender({ termo: "" });

    expect(result.current).toBe("");
  });
});
