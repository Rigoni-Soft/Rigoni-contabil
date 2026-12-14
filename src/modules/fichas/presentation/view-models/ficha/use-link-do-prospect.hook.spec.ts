import { createElement, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";

import {
  gerirLinkAction,
  obterLinkAction,
} from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";

import { FichaContext, type FichaDoContexto } from "./ficha.context";
import { useLinkDoProspect } from "./use-link-do-prospect.hook";

const refresh = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
jest.mock("@/modules/fichas/presentation/view-models/fichas/fichas.actions", () => ({
  gerirLinkAction: jest.fn(),
  obterLinkAction: jest.fn(),
}));

const salvarPendentes = jest.fn();
const ATIVO = {
  estado: "ativo" as const,
  geradoPorNome: "Marta",
  geradoEm: "2026-12-14T12:00:00Z",
  expiraEm: "2026-12-21T12:00:00Z",
};

function montar(sobrescritas: Partial<FichaDoContexto> = {}) {
  const ficha = {
    fichaId: "f1",
    jaGravada: true,
    acoes: { gerenciarLink: true },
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
  return renderHook(() => useLinkDoProspect(), { wrapper });
}

beforeEach(() => {
  refresh.mockReset();
  salvarPendentes.mockReset().mockResolvedValue("f1");
  jest.mocked(obterLinkAction).mockReset().mockResolvedValue({ ok: true, data: null });
  jest
    .mocked(gerirLinkAction)
    .mockReset()
    .mockResolvedValue({ ok: true, data: { token: "abc" } });
});

describe("useLinkDoProspect", () => {
  it("fora do rascunho de quem cuida do link, não aparece nem consulta", () => {
    const { result } = montar({ acoes: { gerenciarLink: false } as FichaDoContexto["acoes"] });

    expect(result.current.visivel).toBe(false);
    expect(obterLinkAction).not.toHaveBeenCalled();
  });

  it("sem saber se há link, não oferece gerar", async () => {
    jest
      .mocked(obterLinkAction)
      .mockResolvedValue({ ok: false, error: { code: "UNEXPECTED", message: "Falhou." } });
    const { result } = montar();

    await waitFor(() => expect(result.current.erro).toBeDefined());

    expect(result.current.gerar).toBeUndefined();
  });

  it("sem link, gera e entrega o endereço e a mensagem", async () => {
    const { result } = montar();
    await waitFor(() => expect(result.current.gerar).toBeDefined());

    await act(async () => result.current.gerar?.aoAcionar());

    expect(gerirLinkAction).toHaveBeenCalledWith({ fichaId: "f1", acao: "gerar" });
    expect(result.current.novo?.url).toBe(`${window.location.origin}/ficha/abc`);
    expect(refresh).toHaveBeenCalled();
  });

  it("copia o endereço e avisa no campo dele", async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const { result } = montar();
    await waitFor(() => expect(result.current.gerar).toBeDefined());
    await act(async () => result.current.gerar?.aoAcionar());

    await act(async () => result.current.novo?.aoCopiar("url"));

    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/ficha/abc`);
    expect(result.current.novo?.avisoDoLink).toBe("Copiado.");
    expect(result.current.novo?.avisoDaMensagem).toBeUndefined();

    writeText.mockRejectedValue(new Error("negado"));
    await act(async () => result.current.novo?.aoCopiar("mensagem"));

    expect(result.current.novo?.avisoDaMensagem).toContain("Selecione o texto");
  });

  it("na Ficha criada agora, gera sem recarregar a tela, para não perder o endereço", async () => {
    const { result } = montar({ fichaId: null, jaGravada: false });

    await act(async () => result.current.gerar?.aoAcionar());

    expect(result.current.novo).toBeDefined();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("com link ativo, oferece revogar e gerar outro", async () => {
    jest.mocked(obterLinkAction).mockResolvedValue({ ok: true, data: ATIVO });
    const { result } = montar();

    await waitFor(() => expect(result.current.revogar).toBeDefined());
    expect(result.current.gerarOutro).toBeDefined();
    expect(result.current.gerar).toBeUndefined();
    expect(result.current.reabrir).toBeUndefined();
  });

  it("com link revogado, oferece reabrir e a recusa aparece", async () => {
    jest
      .mocked(obterLinkAction)
      .mockResolvedValue({ ok: true, data: { ...ATIVO, estado: "revogado" } });
    jest.mocked(gerirLinkAction).mockResolvedValue({
      ok: false,
      error: { code: "CONFLICT", message: "O estado da Ficha não permite esta ação." },
    });
    const { result } = montar();
    await waitFor(() => expect(result.current.reabrir).toBeDefined());

    await act(async () => result.current.reabrir?.aoAcionar());

    expect(result.current.erro).toBe("O estado da Ficha não permite esta ação.");
    expect(result.current.revogar).toBeUndefined();
  });
});
