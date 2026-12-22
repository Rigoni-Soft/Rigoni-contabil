import { createElement, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";

import { transitarFichaAction } from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";

import { FichaContext, type FichaDoContexto } from "./ficha.context";
import { useAcoesDaFicha } from "./use-acoes-da-ficha.hook";

const refresh = jest.fn();
const push = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push }) }));
jest.mock("@/modules/fichas/presentation/view-models/fichas/fichas.actions", () => ({
  listarDelegaveisAction: jest.fn(),
  transitarFichaAction: jest.fn(),
}));
jest.mock("@/presentation/lib/modal-por-id", () => ({
  abrirModal: jest.fn(),
  fecharModal: jest.fn(),
}));

const NENHUMA = {
  editar: false,
  enviar: false,
  confirmar: false,
  devolver: false,
  delegar: false,
  revogarDelegacao: false,
  verificar: false,
  concluir: false,
  gerenciarLink: false,
  cancelar: false,
  pedirCancelamento: false,
  anuirCancelamento: false,
  negarCancelamento: false,
};

function montar(sobrescritas: Partial<FichaDoContexto> = {}) {
  const ficha = {
    fichaId: "f1",
    estado: "confirmada",
    acoes: NENHUMA,
    podeEnviarDaqui: false,
    enviando: false,
    ...sobrescritas,
  } as unknown as FichaDoContexto;
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(
      QueryClientProvider,
      { client: cliente },
      createElement(FichaContext, { value: ficha }, children),
    );
  return renderHook(() => useAcoesDaFicha(), { wrapper });
}

beforeEach(() => {
  refresh.mockReset();
  jest.mocked(transitarFichaAction).mockReset().mockResolvedValue({ ok: true, data: null });
});

describe("useAcoesDaFicha: cancelamento", () => {
  it("só oferece o que as ações do servidor liberam", () => {
    const nenhuma = montar().result.current;
    const doAdmin = montar({ acoes: { ...NENHUMA, cancelar: true } }).result.current;
    const doLider = montar({
      acoes: { ...NENHUMA, anuirCancelamento: true, negarCancelamento: true },
    }).result.current;

    expect(nenhuma.cancelar ?? nenhuma.pedirCancelamento ?? nenhuma.aceitarCancelamento).toBe(
      undefined,
    );
    expect(doAdmin.cancelar).toBeDefined();
    expect(doAdmin.pedirCancelamento).toBeUndefined();
    expect(doLider.aceitarCancelamento).toBeDefined();
    expect(doLider.negarCancelamento).toBeDefined();
    expect(doLider.cancelar).toBeUndefined();
  });

  it("cancelar manda o motivo aparado e atualiza a tela", async () => {
    const { result } = montar({ estado: "rascunho", acoes: { ...NENHUMA, cancelar: true } });

    act(() => result.current.cancelar?.aoMudarMotivo("  Duplicado  "));
    await act(async () => result.current.cancelar?.aoConfirmar());

    expect(transitarFichaAction).toHaveBeenCalledWith({
      fichaId: "f1",
      acao: "cancelar",
      motivo: "Duplicado",
    });
    expect(refresh).toHaveBeenCalled();
  });

  it("pedir cancelamento manda a justificativa", async () => {
    const { result } = montar({ acoes: { ...NENHUMA, pedirCancelamento: true } });

    act(() => result.current.pedirCancelamento?.aoMudarMotivo("Cliente desistiu"));
    await act(async () => result.current.pedirCancelamento?.aoConfirmar());

    expect(transitarFichaAction).toHaveBeenCalledWith({
      fichaId: "f1",
      acao: "pedir_cancelamento",
      justificativa: "Cliente desistiu",
    });
  });

  it("aceitar e negar (com o motivo) chegam ao servidor", async () => {
    const { result } = montar({
      acoes: { ...NENHUMA, anuirCancelamento: true, negarCancelamento: true },
    });

    await act(async () => result.current.aceitarCancelamento?.aoConfirmar());
    act(() => result.current.negarCancelamento?.aoMudarMotivo("Já em andamento"));
    await act(async () => result.current.negarCancelamento?.aoConfirmar());

    expect(transitarFichaAction).toHaveBeenCalledWith({
      fichaId: "f1",
      acao: "anuir_cancelamento",
    });
    expect(transitarFichaAction).toHaveBeenCalledWith({
      fichaId: "f1",
      acao: "negar_cancelamento",
      motivo: "Já em andamento",
    });
  });

  it("a recusa do servidor aparece no painel do cancelamento", async () => {
    jest.mocked(transitarFichaAction).mockResolvedValue({
      ok: false,
      error: { code: "CONFLICT", message: "O formulário passou do ponto sem volta." },
    });
    const { result } = montar({ acoes: { ...NENHUMA, pedirCancelamento: true } });

    act(() => result.current.pedirCancelamento?.aoMudarMotivo("x"));
    await act(async () => result.current.pedirCancelamento?.aoConfirmar());

    expect(result.current.pedirCancelamento?.erro).toBe("O formulário passou do ponto sem volta.");
  });

  it("leva o pedido pendente para a barra", () => {
    const pedido = { pedidoPorNome: "Rita", justificativa: "Desistiu", pedidoEm: null };

    const { result } = montar({ pedidoDeCancelamento: pedido });

    expect(result.current.pedidoDeCancelamento).toEqual(pedido);
  });
});
