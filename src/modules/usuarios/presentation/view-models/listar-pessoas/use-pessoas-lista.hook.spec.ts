import { createElement, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";

import { listarPessoasAction } from "./listar-pessoas.actions";
import { usePessoasLista } from "./use-pessoas-lista.hook";

jest.mock("./listar-pessoas.actions", () => ({ listarPessoasAction: jest.fn() }));

const ANA = {
  id: "u1",
  nome: "Ana",
  email: "ana@x.local",
  papel: "funcionario",
  setor: "rh",
  precisaTrocarSenha: false,
  desativado: false,
  desativacaoPendente: false,
  avatarAtualizadoEm: null,
  acoes: [],
};

function montar() {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: cliente }, children);
  return renderHook(() => usePessoasLista([ANA]), { wrapper });
}

describe("usePessoasLista", () => {
  beforeEach(() => {
    jest.mocked(listarPessoasAction).mockReset().mockResolvedValue({ ok: true, data: [] });
  });

  it("começa pela lista do servidor, sem consultar de novo ao montar", () => {
    const { result } = montar();

    expect(result.current.pessoas).toEqual([ANA]);
    expect(listarPessoasAction).not.toHaveBeenCalled();
  });

  it("filtra pelo Setor, pela situação e pelo nome digitado", async () => {
    const { result } = montar();

    act(() => {
      result.current.aoMudarSetor("rh");
      result.current.aoMudarSituacao("ativo");
      result.current.aoMudarTermo("bia");
    });

    await waitFor(() =>
      expect(listarPessoasAction).toHaveBeenLastCalledWith({
        setor: "rh",
        situacao: "ativo",
        termo: "bia",
      }),
    );
    await waitFor(() => expect(result.current.pessoas).toEqual([]));
    expect(result.current.erro).toBeUndefined();
  });

  it("situação fora de ativo/desativado não vai para a consulta", async () => {
    const { result } = montar();

    act(() => {
      result.current.aoMudarSituacao("qualquer");
      result.current.aoMudarSetor("rh");
    });

    await waitFor(() => expect(listarPessoasAction).toHaveBeenLastCalledWith({ setor: "rh" }));
  });

  it("recusa da consulta vira erro", async () => {
    jest
      .mocked(listarPessoasAction)
      .mockResolvedValue({ ok: false, error: { code: "FORBIDDEN", message: "Sem acesso." } });
    const { result } = montar();

    act(() => result.current.aoMudarSituacao("ativo"));

    await waitFor(() => expect(result.current.erro).toContain("Não foi possível carregar"));
  });
});
