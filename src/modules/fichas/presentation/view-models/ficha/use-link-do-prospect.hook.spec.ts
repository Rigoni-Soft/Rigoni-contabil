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
  token: "abc",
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

  const comAreaDeTransferencia = (writeText: jest.Mock) =>
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });

  it("sem link, gera e já copia o endereço", async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    comAreaDeTransferencia(writeText);
    const { result } = montar();
    await waitFor(() => expect(result.current.carregando).toBe(false));

    await act(async () => result.current.gerar?.aoAcionar());

    expect(gerirLinkAction).toHaveBeenCalledWith({ fichaId: "f1", acao: "gerar" });
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/ficha/abc`);
    expect(refresh).toHaveBeenCalled();
  });

  it("com link ativo, mostra o endereço gravado e oferece só revogar", async () => {
    jest.mocked(obterLinkAction).mockResolvedValue({ ok: true, data: ATIVO });
    const { result } = montar();

    await waitFor(() => expect(result.current.link).toBeDefined());

    expect(result.current.link?.url).toBe(`${window.location.origin}/ficha/abc`);
    expect(result.current.revogar).toBeDefined();
    expect(result.current.gerar).toBeUndefined();
  });

  it("copia o endereço e avisa quando não consegue", async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    comAreaDeTransferencia(writeText);
    jest.mocked(obterLinkAction).mockResolvedValue({ ok: true, data: ATIVO });
    const { result } = montar();
    await waitFor(() => expect(result.current.link).toBeDefined());

    await act(async () => result.current.link?.aoCopiar());

    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/ficha/abc`);
    expect(result.current.link?.aviso).toBe("Copiado.");

    writeText.mockRejectedValue(new Error("negado"));
    await act(async () => result.current.link?.aoCopiar());

    expect(result.current.link?.falha).toContain("Selecione o endereço");
    expect(result.current.link?.aviso).toBeUndefined();
  });

  it("revogar pede confirmação antes de revogar no servidor", async () => {
    jest.mocked(obterLinkAction).mockResolvedValue({ ok: true, data: ATIVO });
    const { result } = montar();
    await waitFor(() => expect(result.current.revogar).toBeDefined());

    await act(async () => result.current.revogar?.aoAcionar());
    expect(gerirLinkAction).not.toHaveBeenCalled();

    await act(async () => result.current.confirmacao.aoConfirmar());
    expect(gerirLinkAction).toHaveBeenCalledWith({ fichaId: "f1", acao: "revogar" });
  });

  it("no formulário criado agora, gera sem recarregar a tela", async () => {
    comAreaDeTransferencia(jest.fn().mockResolvedValue(undefined));
    const marcarLinkNaFichaNova = jest.fn();
    const { result } = montar({ fichaId: null, jaGravada: false, marcarLinkNaFichaNova });

    await act(async () => result.current.gerar?.aoAcionar());

    expect(marcarLinkNaFichaNova).toHaveBeenCalledWith(true);
    expect(refresh).not.toHaveBeenCalled();
  });

  it("com link revogado, não mostra endereço, oferece gerar e a recusa aparece", async () => {
    jest
      .mocked(obterLinkAction)
      .mockResolvedValue({ ok: true, data: { ...ATIVO, estado: "revogado", token: null } });
    jest.mocked(gerirLinkAction).mockResolvedValue({
      ok: false,
      error: { code: "CONFLICT", message: "O estado do formulário não permite esta ação." },
    });
    const { result } = montar();
    await waitFor(() => expect(result.current.carregando).toBe(false));

    expect(result.current.link).toBeUndefined();
    await act(async () => result.current.gerar?.aoAcionar());

    expect(result.current.erro).toBe("O estado do formulário não permite esta ação.");
    expect(result.current.revogar).toBeUndefined();
  });
});
