import { createElement, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";

import {
  criarFichaDeAlteracaoAction,
  criarFichaDeBaixaAction,
  salvarPassoDaFichaAction,
} from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";

import { useAberturaDeBaixa, useReativacaoDoCliente } from "./use-baixa-do-cliente.hook";

const push = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
jest.mock("@/modules/fichas/presentation/view-models/fichas/fichas.actions", () => ({
  criarFichaDeAlteracaoAction: jest.fn(),
  criarFichaDeBaixaAction: jest.fn(),
  salvarPassoDaFichaAction: jest.fn(),
}));
jest.mock("@/presentation/lib/modal-por-id", () => ({
  abrirModal: jest.fn(),
  fecharModal: jest.fn(),
}));

const CLIENTE = "11111111-1111-4111-8111-111111111111";
const FICHA = "22222222-2222-4222-8222-222222222222";

const embrulho = ({ children }: { children: ReactNode }) =>
  createElement(
    QueryClientProvider,
    { client: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
    children,
  );

beforeEach(() => {
  push.mockReset();
  jest
    .mocked(criarFichaDeBaixaAction)
    .mockReset()
    .mockResolvedValue({ ok: true, data: { id: FICHA } });
  jest
    .mocked(salvarPassoDaFichaAction)
    .mockReset()
    .mockResolvedValue({ ok: true, data: { id: FICHA } as never });
  jest
    .mocked(criarFichaDeAlteracaoAction)
    .mockReset()
    .mockResolvedValue({ ok: true, data: { id: FICHA } });
});

describe("useAberturaDeBaixa", () => {
  it("sem motivo ou sem data, não cria nada e diz o que falta", async () => {
    const { result } = renderHook(() => useAberturaDeBaixa(CLIENTE), { wrapper: embrulho });

    act(() => result.current.aoMudar({ dataDeFim: "2027-01-31", motivo: "  " }));
    await act(async () => result.current.aoConfirmar());

    expect(result.current.errosDosCampos).toEqual({ motivo: "Escreva o motivo da baixa." });
    expect(criarFichaDeBaixaAction).not.toHaveBeenCalled();

    act(() => result.current.aoMudar({ motivo: "Encerrou" }));

    expect(result.current.errosDosCampos).toEqual({});
  });

  it("cria a Ficha, grava o passo da baixa só com o preenchido e leva à Ficha", async () => {
    const { result } = renderHook(() => useAberturaDeBaixa(CLIENTE), { wrapper: embrulho });

    act(() =>
      result.current.aoMudar({
        dataDeFim: "2027-01-31",
        motivo: " Encerrou ",
        escritorioQueAssume: "Contábil Nova",
      }),
    );
    await act(async () => result.current.aoConfirmar());

    expect(criarFichaDeBaixaAction).toHaveBeenCalledWith({ clienteId: CLIENTE });
    expect(salvarPassoDaFichaAction).toHaveBeenCalledWith({
      fichaId: FICHA,
      passo: "baixa",
      dados: { dataDeFim: "2027-01-31", motivo: "Encerrou", escritorioQueAssume: "Contábil Nova" },
    });
    expect(push).toHaveBeenCalledWith(`/admin/formularios/${FICHA}`);
  });

  it("a recusa do servidor vira o erro do painel e não grava passo", async () => {
    jest.mocked(criarFichaDeBaixaAction).mockResolvedValue({
      ok: false,
      error: { code: "CONFLICT", message: "O Cliente já tem baixa." },
    });
    const { result } = renderHook(() => useAberturaDeBaixa(CLIENTE), { wrapper: embrulho });

    act(() => result.current.aoMudar({ dataDeFim: "2027-01-31", motivo: "x" }));
    await act(async () => result.current.aoConfirmar());

    expect(result.current.erro).toBe("O Cliente já tem baixa.");
    expect(salvarPassoDaFichaAction).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });

  it("se gravar a baixa falha, mostra o erro, não navega e a nova tentativa reaproveita a Ficha criada", async () => {
    jest.mocked(salvarPassoDaFichaAction).mockResolvedValueOnce({
      ok: false,
      error: { code: "INTERNAL", message: "Não foi possível salvar." },
    });
    const { result } = renderHook(() => useAberturaDeBaixa(CLIENTE), { wrapper: embrulho });

    act(() => result.current.aoMudar({ dataDeFim: "2027-01-31", motivo: "Encerrou" }));
    await act(async () => result.current.aoConfirmar());

    expect(result.current.erro).toBe("Não foi possível salvar.");
    expect(push).not.toHaveBeenCalled();

    await act(async () => result.current.aoConfirmar());

    expect(criarFichaDeBaixaAction).toHaveBeenCalledTimes(1);
    expect(salvarPassoDaFichaAction).toHaveBeenCalledTimes(2);
    expect(push).toHaveBeenCalledWith(`/admin/formularios/${FICHA}`);
  });
});

describe("useReativacaoDoCliente", () => {
  it("reativar abre a Ficha de alteração com a opção de reativar e leva a ela", async () => {
    const { result } = renderHook(() => useReativacaoDoCliente(CLIENTE), { wrapper: embrulho });

    await act(async () => result.current.aoReativar());

    expect(criarFichaDeAlteracaoAction).toHaveBeenCalledWith({
      clienteId: CLIENTE,
      reativar: true,
    });
    expect(push).toHaveBeenCalledWith(`/admin/formularios/${FICHA}`);
  });

  it("a recusa do servidor aparece como erro", async () => {
    jest.mocked(criarFichaDeAlteracaoAction).mockResolvedValue({
      ok: false,
      error: { code: "CONFLICT", message: "O Cliente não está baixado." },
    });
    const { result } = renderHook(() => useReativacaoDoCliente(CLIENTE), { wrapper: embrulho });

    await act(async () => result.current.aoReativar());

    expect(result.current.erro).toBe("O Cliente não está baixado.");
    expect(push).not.toHaveBeenCalled();
  });
});
