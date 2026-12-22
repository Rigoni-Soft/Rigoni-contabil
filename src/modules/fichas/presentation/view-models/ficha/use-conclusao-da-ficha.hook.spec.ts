import { createElement, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";

import { concluirFichaAction } from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";

import { useConclusaoDaFicha } from "./use-conclusao-da-ficha.hook";

jest.mock("@/modules/fichas/presentation/view-models/fichas/fichas.actions", () => ({
  concluirFichaAction: jest.fn(),
}));

function envoltorio() {
  const cliente = new QueryClient();
  return function Envoltorio({ children }: { children: ReactNode }) {
    return createElement(QueryClientProvider, { client: cliente }, children);
  };
}

function montar() {
  const hook = renderHook(() => useConclusaoDaFicha({ fichaId: "f1", tipo: "abertura" }), {
    wrapper: envoltorio(),
  });
  act(() => hook.result.current.aoMudarCnpj("11.222.333/0001-81"));
  return hook;
}

const recusar = (fields?: Record<string, string[]>) =>
  jest.mocked(concluirFichaAction).mockResolvedValue({
    ok: false,
    error: { code: "VALIDATION_ERROR", message: "Já existe.", fields },
  });

beforeEach(() => {
  jest
    .mocked(concluirFichaAction)
    .mockReset()
    .mockResolvedValue({ ok: true, data: { clienteId: "c1" } });
});

describe("useConclusaoDaFicha na alteração", () => {
  it("sem CNPJ no formulário, manda corrigir lá", () => {
    const { result } = renderHook(() => useConclusaoDaFicha({ fichaId: "f1", tipo: "alteracao" }), {
      wrapper: envoltorio(),
    });

    act(() => result.current.aoSairDoCnpj());

    expect(result.current.erro).toEqual({
      texto: "Preencha o CNPJ no formulário antes de concluir.",
    });
  });

  it("já traz o CNPJ do formulário", () => {
    const { result } = renderHook(
      () =>
        useConclusaoDaFicha({ fichaId: "f1", tipo: "alteracao", cnpjDaFicha: "11222333000181" }),
      { wrapper: envoltorio() },
    );

    expect(result.current.cnpj).toBe("11.222.333/0001-81");
  });
});

describe("useConclusaoDaFicha na transferência", () => {
  it("já traz o CNPJ do formulário, mascarado, e conclui com ele", async () => {
    const { result } = renderHook(
      () =>
        useConclusaoDaFicha({
          fichaId: "f1",
          tipo: "transferencia",
          cnpjDaFicha: "11222333000181",
        }),
      { wrapper: envoltorio() },
    );

    expect(result.current.tipo).toBe("transferencia");
    expect(result.current.cnpj).toBe("11.222.333/0001-81");
    expect(result.current.podeConcluir).toBe(true);

    await act(async () => result.current.aoConcluir());

    expect(concluirFichaAction).toHaveBeenCalledWith({ fichaId: "f1", cnpj: "11.222.333/0001-81" });
  });
});

describe("useConclusaoDaFicha", () => {
  it("avisa o CNPJ incompleto ao sair do campo", () => {
    const { result } = montar();
    act(() => result.current.aoMudarCnpj("11.222"));
    expect(result.current.erro).toBeUndefined();

    act(() => result.current.aoSairDoCnpj());

    expect(result.current.erro).toEqual({ texto: "Informe o CNPJ completo." });
  });

  it("falha sem campo não marca o CNPJ, e digitar limpa o aviso", async () => {
    recusar();
    const { result } = montar();

    await act(async () => result.current.aoConcluir());

    expect(result.current.erro).toBeUndefined();
    expect(result.current.falha).toBe("Já existe.");

    act(() => result.current.aoMudarCnpj("11.222"));
    expect(result.current.falha).toBeUndefined();
  });

  it("conclui e passa a oferecer o Cliente criado", async () => {
    const { result } = montar();

    await act(async () => result.current.aoConcluir());

    expect(concluirFichaAction).toHaveBeenCalledWith({
      fichaId: "f1",
      cnpj: "11.222.333/0001-81",
    });
    expect(result.current.hrefDoCliente).toBe("/clientes/c1");
  });

  it("não conclui quando as providências editadas não foram salvas", async () => {
    const antesDeConcluir = jest.fn().mockResolvedValue(false);
    const { result } = renderHook(
      () => useConclusaoDaFicha({ fichaId: "f1", tipo: "abertura", antesDeConcluir }),
      { wrapper: envoltorio() },
    );

    await act(async () => result.current.aoConcluir());

    expect(concluirFichaAction).not.toHaveBeenCalled();
    expect(result.current.falha).toMatch(/as providências não foram salvas/);
  });

  it("recusa do servidor avisa quem chamou, para recarregar o que já foi salvo", async () => {
    recusar();
    const aoFalhar = jest.fn();
    const { result } = renderHook(
      () => useConclusaoDaFicha({ fichaId: "f1", tipo: "abertura", aoFalhar }),
      { wrapper: envoltorio() },
    );

    await act(async () => result.current.aoConcluir());

    expect(aoFalhar).toHaveBeenCalledTimes(1);
  });

  it("falha de rede não recarrega a página, para não perder o que está na tela", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    jest.mocked(concluirFichaAction).mockRejectedValue(new Error("rede"));
    const aoFalhar = jest.fn();
    const { result } = renderHook(
      () => useConclusaoDaFicha({ fichaId: "f1", tipo: "abertura", aoFalhar }),
      { wrapper: envoltorio() },
    );

    await act(async () => result.current.aoConcluir());

    expect(result.current.falha).toBeDefined();
    expect(aoFalhar).not.toHaveBeenCalled();
  });

  it.each([
    [{ clienteId: ["c9"] }, { href: "/clientes/c9", rotulo: "Abrir o Cliente" }],
    [
      { clienteId: ["c9"], clienteInativo: ["c9"] },
      { href: "/clientes/c9", rotulo: "Abrir o Cliente e reativá-lo" },
    ],
    [{ fichaId: ["f9"] }, { href: "/admin/formularios/f9", rotulo: "Abrir o outro formulário" }],
  ])("CNPJ em uso %p leva ao atalho certo", async (fields, atalho) => {
    recusar(fields);
    const { result } = montar();

    await act(async () => result.current.aoConcluir());

    expect(result.current.erro).toEqual({ texto: "Já existe.", atalho });
  });
});
