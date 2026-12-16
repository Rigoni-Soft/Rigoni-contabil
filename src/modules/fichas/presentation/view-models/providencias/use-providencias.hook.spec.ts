import { createElement, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";

import type { ProvidenciaDaFichaDto } from "@/modules/fichas/application/dtos/ficha.dto";
import {
  marcarProvidenciaDaFichaAction,
  marcarProvidenciaDoClienteAction,
} from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";

import { useProvidencias } from "./use-providencias.hook";

const refresh = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
jest.mock("@/modules/fichas/presentation/view-models/fichas/fichas.actions", () => ({
  marcarProvidenciaDaFichaAction: jest.fn(),
  marcarProvidenciaDoClienteAction: jest.fn(),
}));

const prefeitura: ProvidenciaDaFichaDto = {
  chave: "vinculo_com_a_prefeitura",
  nome: "Vínculo com a prefeitura",
  obrigatoria: false,
  estado: "a_fazer",
  data: null,
  observacao: null,
  valor: null,
  tipoDeValor: "protocolo",
  documento: null,
  documentoAnexado: false,
  acessoAPortal: true,
  setorDoAcesso: null,
  responsavel: null,
  prazo: null,
  diasParaVencer: null,
  vencida: false,
  cumprida: false,
  marcadoEm: null,
};
const SETORES = [{ valor: "simples_nacional", rotulo: "Simples Nacional" }];

function montar(parcial: Partial<Parameters<typeof useProvidencias>[0]> = {}) {
  const cliente = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: cliente }, children);
  return renderHook(
    () =>
      useProvidencias({
        alvo: { fichaId: "f1" },
        itens: [prefeitura],
        setores: SETORES,
        podeMarcar: true,
        ...parcial,
      }),
    { wrapper },
  );
}

beforeEach(() => {
  refresh.mockReset();
  jest
    .mocked(marcarProvidenciaDaFichaAction)
    .mockReset()
    .mockResolvedValue({ ok: true, data: null });
  jest
    .mocked(marcarProvidenciaDoClienteAction)
    .mockReset()
    .mockResolvedValue({ ok: true, data: null });
});

describe("useProvidencias", () => {
  it("quem não marca só lê: sem ação de editar", () => {
    const { result } = montar({ podeMarcar: false });

    expect(result.current.aoEditar).toBeUndefined();
    expect(result.current.grupos).toHaveLength(1);
  });

  it("abre a edição com os valores da providência e o rótulo do valor", () => {
    const { result } = montar();

    act(() => result.current.aoEditar?.(prefeitura.chave));

    expect(result.current.emEdicao).toMatchObject({
      chave: prefeitura.chave,
      rotuloDoValor: "Protocolo",
      opcoesDeSetor: SETORES,
      valores: { estado: "a_fazer", valor: "" },
    });
  });

  it("salva na Ficha com a marca limpa, fecha, devolve o foco e atualiza a tela", async () => {
    const { result } = montar();
    act(() => result.current.aoEditar?.(prefeitura.chave));
    act(() =>
      result.current.emEdicao?.aoMudar({
        estado: "feito",
        valor: " PROT-1 ",
        setorDoAcesso: "simples_nacional",
      }),
    );

    await act(async () => result.current.emEdicao?.aoSalvar());

    expect(marcarProvidenciaDaFichaAction).toHaveBeenCalledWith({
      fichaId: "f1",
      chave: prefeitura.chave,
      estado: "feito",
      responsavel: null,
      data: null,
      observacao: null,
      valor: "PROT-1",
      setorDoAcesso: "simples_nacional",
    });
    expect(result.current.emEdicao).toBeUndefined();
    expect(result.current.chaveParaFocar).toBe(prefeitura.chave);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("no Cliente usa a action do Cliente", async () => {
    const { result } = montar({ alvo: { clienteId: "c1" } });
    act(() => result.current.aoEditar?.(prefeitura.chave));

    await act(async () => result.current.emEdicao?.aoSalvar());

    expect(marcarProvidenciaDoClienteAction).toHaveBeenCalledWith(
      expect.objectContaining({ clienteId: "c1", chave: prefeitura.chave }),
    );
    expect(marcarProvidenciaDaFichaAction).not.toHaveBeenCalled();
  });

  it("mantém a edição aberta e mostra o erro quando a recusa vem do servidor", async () => {
    jest.mocked(marcarProvidenciaDaFichaAction).mockResolvedValue({
      ok: false,
      error: { code: "FORBIDDEN", message: "Só o Societário marca providências." },
    });
    const { result } = montar();
    act(() => result.current.aoEditar?.(prefeitura.chave));

    await act(async () => result.current.emEdicao?.aoSalvar());

    expect(result.current.emEdicao?.erro).toBe("Só o Societário marca providências.");
    expect(refresh).not.toHaveBeenCalled();
  });

  it("cancelar fecha a edição e devolve o foco ao botão", () => {
    const { result } = montar();
    act(() => result.current.aoEditar?.(prefeitura.chave));

    act(() => result.current.emEdicao?.aoCancelar());

    expect(result.current.emEdicao).toBeUndefined();
    expect(result.current.chaveParaFocar).toBe(prefeitura.chave);
    expect(marcarProvidenciaDaFichaAction).not.toHaveBeenCalled();
  });
});
