import { createElement, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";

import {
  buscarFichasAction,
  listarFichasAction,
} from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";

import { useListaDeFichas } from "./use-lista-de-fichas.hook";

jest.mock("@/modules/fichas/presentation/view-models/fichas/fichas.actions", () => ({
  listarFichasAction: jest.fn(),
  buscarFichasAction: jest.fn(),
}));

const FICHA = {
  id: "f1",
  tipo: "abertura",
  estado: "rascunho",
  nome: "Padaria Ltda",
  criadaEm: "2026-12-10T13:00:00Z",
  verificada: false,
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
  jest.mocked(buscarFichasAction).mockReset().mockResolvedValue({ ok: true, data: [] });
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

  it("buscar por termo troca a lista pelos resultados da busca de Ficha", async () => {
    jest.mocked(buscarFichasAction).mockResolvedValue({
      ok: true,
      data: [
        {
          tipo: "ficha",
          temMais: false,
          itens: [
            { id: "f9", titulo: "Mercearia Ltda", dados: { tipo: "baixa", estado: "enviada" } },
          ],
        },
      ],
    });
    const { result } = montar();

    act(() => result.current.aoMudarTermo("mercearia"));

    await waitFor(() => expect(result.current.fichas.map((f) => f.id)).toEqual(["f9"]));
    expect(buscarFichasAction).toHaveBeenCalledWith({ termo: "mercearia" });
    expect(result.current.fichas[0]).toMatchObject({
      nome: "Mercearia Ltda",
      tipo: "Baixa",
      estado: "Preenchido pelo prospect",
    });
  });

  it("termo curto mantém a lista e não busca", () => {
    const { result } = montar();

    act(() => result.current.aoMudarTermo("me"));

    expect(buscarFichasAction).not.toHaveBeenCalled();
    expect(result.current.fichas).toHaveLength(1);
  });

  it("falha na consulta mostra o erro", async () => {
    jest
      .mocked(listarFichasAction)
      .mockResolvedValue({ ok: false, error: { code: "X", message: "falhou" } });
    const { result } = montar();

    act(() => result.current.aoMudarTipo("baixa"));

    await waitFor(() =>
      expect(result.current.erro).toBe(
        "Não foi possível carregar os formulários. Tente novamente.",
      ),
    );
  });
});
