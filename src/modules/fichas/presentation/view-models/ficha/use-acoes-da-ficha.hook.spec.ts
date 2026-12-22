import { createElement, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";

import {
  listarDelegaveisAction,
  transitarFichaAction,
} from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";

import { FichaContext, type FichaDoContexto } from "./ficha.context";
import { useAcoesDaFicha } from "./use-acoes-da-ficha.hook";

const refresh = jest.fn();
const push = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push }) }));
jest.mock("@/modules/fichas/presentation/view-models/fichas/fichas.actions", () => ({
  listarDelegaveisAction: jest.fn(),
  transitarFichaAction: jest.fn(),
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

const enviar = jest.fn();
const salvarPendentes = jest.fn();

function montar(sobrescritas: Partial<FichaDoContexto> = {}) {
  const ficha = {
    fichaId: "f1",
    estado: "aguardando_confirmacao",
    acoes: NENHUMA,
    podeEnviarDaqui: false,
    enviando: false,
    enviar,
    salvarPendentes,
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

const oferecidas = (tela: ReturnType<typeof useAcoesDaFicha>) =>
  (["confirmar", "enviarAoAdm", "devolver", "delegar", "revogar"] as const).filter(
    (acao) => tela[acao],
  );

beforeEach(() => {
  refresh.mockReset();
  push.mockReset();
  enviar.mockReset();
  salvarPendentes.mockReset().mockResolvedValue("f1");
  jest.mocked(transitarFichaAction).mockReset().mockResolvedValue({ ok: true, data: null });
  jest
    .mocked(listarDelegaveisAction)
    .mockReset()
    .mockResolvedValue({ ok: true, data: [{ id: "l1", nome: "Rita", setor: "societario" }] });
});

describe("useAcoesDaFicha: o que se oferece", () => {
  it("o delegado só confirma ou devolve", () => {
    const { result } = montar({ acoes: { ...NENHUMA, confirmar: true, devolver: true } });

    expect(oferecidas(result.current)).toEqual(["confirmar", "devolver"]);
  });

  it("o Admin que preencheu escolhe entre confirmar agora e enviar ao ADM", () => {
    const { result } = montar({
      estado: "rascunho",
      acoes: { ...NENHUMA, confirmar: true, enviar: true },
      podeEnviarDaqui: true,
    });

    expect(oferecidas(result.current)).toEqual(["confirmar", "enviarAoAdm"]);
    expect(result.current.confirmar?.rotulo).toBe("Confirmar agora");
    act(() => result.current.enviarAoAdm?.aoAcionar());
    expect(enviar).toHaveBeenCalled();
  });

  it("com delegação, leva o nome e o motivo para a barra", () => {
    const { result } = montar({
      delegadoNome: "Rita",
      motivo: "Falta o RG",
      acoes: { ...NENHUMA, revogarDelegacao: true },
    });

    expect(oferecidas(result.current)).toEqual(["revogar"]);
    expect(result.current.delegadoNome).toBe("Rita");
    expect(result.current.motivoDaDevolucao).toBe("Falta o RG");
  });
});

describe("useAcoesDaFicha: transições", () => {
  it("confirmar salva o que está pendente antes e atualiza a tela", async () => {
    const { result } = montar({ acoes: { ...NENHUMA, confirmar: true } });

    await act(async () => result.current.confirmar?.aoAcionar());

    expect(salvarPendentes).toHaveBeenCalled();
    expect(transitarFichaAction).toHaveBeenCalledWith({ fichaId: "f1", acao: "confirmar" });
    expect(refresh).toHaveBeenCalled();
  });

  it("a recusa do servidor vira o erro da barra", async () => {
    jest.mocked(transitarFichaAction).mockResolvedValue({
      ok: false,
      error: { code: "VALIDATION_ERROR", message: "Informe o Regime." },
    });
    const { result } = montar({ acoes: { ...NENHUMA, confirmar: true } });

    await act(async () => result.current.confirmar?.aoAcionar());

    expect(result.current.erro).toBe("Informe o Regime.");
    expect(refresh).not.toHaveBeenCalled();
  });

  it("devolver manda o motivo sem as pontas em branco", async () => {
    const { result } = montar({ acoes: { ...NENHUMA, devolver: true } });
    act(() => result.current.devolver?.aoMudarMotivo("  Falta o RG  "));

    await act(async () => result.current.devolver?.aoConfirmar());

    expect(transitarFichaAction).toHaveBeenCalledWith({
      fichaId: "f1",
      acao: "devolver",
      motivo: "Falta o RG",
    });
  });

  it("verificar leva à tela Providenciar", async () => {
    const { result } = montar({ estado: "confirmada", acoes: { ...NENHUMA, verificar: true } });

    await act(async () => result.current.verificar?.aoAcionar());

    expect(transitarFichaAction).toHaveBeenCalledWith({ fichaId: "f1", acao: "verificar" });
    expect(push).toHaveBeenCalledWith("/admin/formularios/f1/providencias");
  });

  it.each([
    ["confirmada", "Pedir atualização"],
    ["aguardando_confirmacao", "Devolver"],
  ])("na Ficha %s o botão de devolver diz %s", (estado, rotulo) => {
    const { result } = montar({ estado, acoes: { ...NENHUMA, devolver: true } });

    expect(result.current.devolver?.textos.rotulo).toBe(rotulo);
  });

  it("a falha ao enviar ao ADM aparece na barra", () => {
    const { result } = montar({ erroDaBarra: "Não deu para enviar." });

    expect(result.current.erro).toBe("Não deu para enviar.");
  });

  it("delegar só carrega os Líderes ao abrir e manda a escolha", async () => {
    const { result } = montar({ acoes: { ...NENHUMA, delegar: true } });
    expect(listarDelegaveisAction).not.toHaveBeenCalled();

    act(() => result.current.delegar?.aoAbrir());
    await waitFor(() =>
      expect(result.current.delegar?.lideres).toEqual([
        { id: "l1", rotulo: "Rita (Líder do Societário)" },
      ]),
    );
    act(() => result.current.delegar?.aoEscolher("l1"));
    await act(async () => result.current.delegar?.aoConfirmar());

    expect(transitarFichaAction).toHaveBeenCalledWith({
      fichaId: "f1",
      acao: "delegar",
      liderId: "l1",
    });
  });
});
