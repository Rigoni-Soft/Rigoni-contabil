import { createElement, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";

import { criarFichaDeAlteracaoAction } from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";

import { useAbrirAlteracao } from "./use-abrir-alteracao.hook";

const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(QueryClientProvider, { client: new QueryClient() }, children);
const push = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
jest.mock("@/modules/fichas/presentation/view-models/fichas/fichas.actions", () => ({
  criarFichaDeAlteracaoAction: jest.fn(),
}));

beforeEach(() => {
  push.mockReset();
  jest.mocked(criarFichaDeAlteracaoAction).mockReset();
});

describe("useAbrirAlteracao", () => {
  it("abre a Ficha criada para o Cliente", async () => {
    jest.mocked(criarFichaDeAlteracaoAction).mockResolvedValue({ ok: true, data: { id: "f-1" } });
    const { result } = renderHook(() => useAbrirAlteracao("c-1"), { wrapper });

    await act(async () => result.current.aoAbrir());

    expect(criarFichaDeAlteracaoAction).toHaveBeenCalledWith({ clienteId: "c-1" });
    expect(push).toHaveBeenCalledWith("/admin/formularios/f-1");
    expect(result.current.abrindo).toBe(true);
  });

  it("recusa do servidor vira mensagem e não navega", async () => {
    jest.mocked(criarFichaDeAlteracaoAction).mockResolvedValue({
      ok: false,
      error: { code: "FORBIDDEN", message: "Não pode." },
    });
    const { result } = renderHook(() => useAbrirAlteracao("c-1"), { wrapper });

    await act(async () => result.current.aoAbrir());

    expect(result.current.erro).toBe("Não pode.");
    expect(push).not.toHaveBeenCalled();
    expect(result.current.abrindo).toBe(false);
  });
});
