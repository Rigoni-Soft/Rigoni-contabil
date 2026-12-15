import { createElement, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";

import { concluirFichaAction } from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";

import { FichaContext, type FichaDoContexto } from "./ficha.context";
import { useConclusaoDaFicha } from "./use-conclusao-da-ficha.hook";

const refresh = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
jest.mock("@/modules/fichas/presentation/view-models/fichas/fichas.actions", () => ({
  concluirFichaAction: jest.fn(),
}));

const salvarPendentes = jest.fn();

function montar(concluir = true) {
  const ficha = { acoes: { concluir }, salvarPendentes } as unknown as FichaDoContexto;
  const cliente = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(
      QueryClientProvider,
      { client: cliente },
      createElement(FichaContext, { value: ficha }, children),
    );
  const hook = renderHook(() => useConclusaoDaFicha(), { wrapper });
  act(() => hook.result.current.aoMudarCnpj("11.222.333/0001-81"));
  return hook;
}

const recusar = (fields?: Record<string, string[]>) =>
  jest.mocked(concluirFichaAction).mockResolvedValue({
    ok: false,
    error: { code: "VALIDATION_ERROR", message: "Já existe.", fields },
  });

beforeEach(() => {
  refresh.mockReset();
  salvarPendentes.mockReset().mockResolvedValue("f1");
  jest
    .mocked(concluirFichaAction)
    .mockReset()
    .mockResolvedValue({ ok: true, data: { clienteId: "c1" } });
});

describe("useConclusaoDaFicha na transferência", () => {
  it("já traz o CNPJ do formulário, mascarado, e conclui com ele", async () => {
    const ficha = {
      tipo: "transferencia",
      dados: { empresa: { cnpj: "11222333000181" } },
      acoes: { concluir: true },
      salvarPendentes,
    } as unknown as FichaDoContexto;
    const cliente = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(
        QueryClientProvider,
        { client: cliente },
        createElement(FichaContext, { value: ficha }, children),
      );
    const { result } = renderHook(() => useConclusaoDaFicha(), { wrapper });

    expect(result.current.transferencia).toBe(true);
    expect(result.current.cnpj).toBe("11.222.333/0001-81");
    expect(result.current.podeConcluir).toBe(true);

    await act(async () => result.current.aoConcluir());

    expect(concluirFichaAction).toHaveBeenCalledWith({ fichaId: "f1", cnpj: "11.222.333/0001-81" });
  });
});

describe("useConclusaoDaFicha", () => {
  it("só aparece para quem pode concluir", () => {
    expect(montar(false).result.current.visivel).toBe(false);
    expect(montar(true).result.current.visivel).toBe(true);
  });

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
    expect(refresh).toHaveBeenCalled();
  });

  it.each([
    [{ clienteId: ["c9"] }, { href: "/clientes/c9", rotulo: "Abrir o Cliente" }],
    [{ fichaId: ["f9"] }, { href: "/admin/formularios/f9", rotulo: "Abrir o outro formulário" }],
  ])("CNPJ em uso %p leva ao atalho certo", async (fields, atalho) => {
    recusar(fields);
    const { result } = montar();

    await act(async () => result.current.aoConcluir());

    expect(result.current.erro).toEqual({ texto: "Já existe.", atalho });
  });
});
