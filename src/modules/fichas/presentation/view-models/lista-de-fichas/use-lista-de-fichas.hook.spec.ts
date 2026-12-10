import { createElement, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";

import { listarFichasAction } from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";

import { useListaDeFichas } from "./use-lista-de-fichas.hook";

jest.mock("@/modules/fichas/presentation/view-models/fichas/fichas.actions", () => ({
  listarFichasAction: jest.fn(),
}));

const FICHA = {
  id: "f1",
  tipo: "abertura",
  estado: "rascunho",
  nome: "Padaria Ltda",
  criadaEm: "2026-12-10T13:00:00Z",
  atualizadaEm: "2026-12-10T13:00:00Z",
};

function montar() {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: cliente }, children);
  return renderHook(() => useListaDeFichas([FICHA]), { wrapper });
}

beforeEach(() => {
  jest.mocked(listarFichasAction).mockReset().mockResolvedValue({ ok: true, data: [] });
});

describe("useListaDeFichas", () => {
  it("começa pela lista do servidor, sem consultar de novo", () => {
    const { result } = montar();

    expect(result.current.fichas).toHaveLength(1);
    expect(listarFichasAction).not.toHaveBeenCalled();
  });

  it("filtrar por tipo e estado consulta com o filtro", async () => {
    const { result } = montar();

    act(() => result.current.aoMudarTipo("baixa"));
    act(() => result.current.aoMudarEstado("rascunho"));

    await waitFor(() =>
      expect(listarFichasAction).toHaveBeenLastCalledWith({ tipo: "baixa", estado: "rascunho" }),
    );
  });

  it("falha na consulta mostra o erro", async () => {
    jest
      .mocked(listarFichasAction)
      .mockResolvedValue({ ok: false, error: { code: "X", message: "falhou" } });
    const { result } = montar();

    act(() => result.current.aoMudarTipo("baixa"));

    await waitFor(() =>
      expect(result.current.erro).toBe("Não foi possível carregar as Fichas. Tente novamente."),
    );
  });
});
