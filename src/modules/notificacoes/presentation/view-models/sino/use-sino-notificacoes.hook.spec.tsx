import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";

import type { NotificacaoDto } from "@/modules/notificacoes/application/dtos/notificacao.dto";

import { useSinoNotificacoes } from "./use-sino-notificacoes.hook";

const push = jest.fn();
let pathname = "/";
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  usePathname: () => pathname,
}));

const contarMock = jest.fn();
const listarMock = jest.fn();
const marcarMock = jest.fn();
jest.mock("./notificacoes.actions", () => ({
  contarNotificacoesNaoVistasAction: () => contarMock(),
  listarNotificacoesAction: (cursor: unknown) => listarMock(cursor),
  marcarNotificacaoVistaAction: (id: string) => marcarMock(id),
}));

const notificacao = (id: string, vistoEm: string | null = null): NotificacaoDto => ({
  id,
  tipo: "novo_cliente",
  clienteId: `c-${id}`,
  fichaId: null,
  alteracaoId: null,
  alteracaoNumero: null,
  mensagem: null,
  regime: null,
  setor: null,
  dados: null,
  criadoEm: "2026-10-22T15:30:00.000Z",
  vistoEm,
  titulo: "Notificação",
  href: `/clientes/c-${id}`,
});

function renderizar(usuarioId = "user-a", client = new QueryClient()) {
  return renderHook(() => useSinoNotificacoes("painel", usuarioId), {
    wrapper: ({ children }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
}

let modal: HTMLDialogElement;

describe("useSinoNotificacoes", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    document.body.innerHTML = '<dialog id="painel"></dialog>';
    modal = document.getElementById("painel") as HTMLDialogElement;
    modal.open = false;
    modal.showModal = jest.fn(() => {
      modal.open = true;
    });
    modal.close = jest.fn(() => {
      modal.open = false;
    });
    pathname = "/";
    contarMock.mockResolvedValue({ ok: true, data: 2 });
    marcarMock.mockResolvedValue({ ok: true, data: undefined });
  });

  it("lê o contador ao montar e não lê a lista antes de abrir", async () => {
    const { result } = renderizar();

    await waitFor(() => expect(result.current.contador).toBe(2));
    expect(contarMock).toHaveBeenCalledTimes(1);
    expect(listarMock).not.toHaveBeenCalled();
  });

  it("falha na leitura do contador mantém zero sem quebrar", async () => {
    contarMock.mockResolvedValue({ ok: false, error: { code: "UNAUTHORIZED", message: "x" } });
    const { result } = renderizar();

    await waitFor(() => expect(contarMock).toHaveBeenCalled());
    expect(result.current.contador).toBe(0);
  });

  it("a cada navegação o contador é lido de novo", async () => {
    const { rerender } = renderizar();
    await waitFor(() => expect(contarMock).toHaveBeenCalledTimes(1));

    pathname = "/clientes/c1";
    rerender();

    await waitFor(() => expect(contarMock).toHaveBeenCalledTimes(2));
  });

  it("polling de 30 s relê o contador", async () => {
    jest.useFakeTimers();
    try {
      const { result } = renderizar();
      await act(async () => {
        await jest.advanceTimersByTimeAsync(0);
      });
      expect(result.current.contador).toBe(2);
      contarMock.mockResolvedValue({ ok: true, data: 3 });

      await act(async () => {
        await jest.advanceTimersByTimeAsync(30_000);
        await jest.advanceTimersByTimeAsync(1);
      });

      expect(result.current.contador).toBe(3);
    } finally {
      jest.useRealTimers();
    }
  });

  it("abrir carrega a primeira página; 'carregar mais' usa o cursor da página anterior", async () => {
    const cursor = { visto: false, criadoEm: "2026-10-22T15:30:00.000Z", id: "a1" };
    listarMock
      .mockResolvedValueOnce({
        ok: true,
        data: { itens: [notificacao("a1")], proximoCursor: cursor },
      })
      .mockResolvedValueOnce({
        ok: true,
        data: { itens: [notificacao("a2", "2026-10-22T16:00:00.000Z")], proximoCursor: null },
      });
    const { result } = renderizar();

    act(() => result.current.aoAbrir());
    await waitFor(() => expect(result.current.notificacoes).toHaveLength(1));
    expect(listarMock).toHaveBeenCalledWith(null);
    expect(result.current.temMais).toBe(true);
    expect(marcarMock).not.toHaveBeenCalled();

    act(() => result.current.aoCarregarMais());
    await waitFor(() => expect(result.current.notificacoes).toHaveLength(2));
    expect(listarMock).toHaveBeenLastCalledWith(cursor);
    expect(result.current.notificacoes[1].visto).toBe(true);
    expect(result.current.temMais).toBe(false);
  });

  it("clicar num notificacao não visto marca como visto, navega ao Cliente e relê o contador", async () => {
    listarMock.mockResolvedValue({
      ok: true,
      data: { itens: [notificacao("a1")], proximoCursor: null },
    });
    const { result } = renderizar();
    act(() => result.current.aoAbrir());
    await waitFor(() => expect(result.current.notificacoes).toHaveLength(1));
    contarMock.mockResolvedValue({ ok: true, data: 1 });

    await act(() => result.current.aoSelecionar(result.current.notificacoes[0]));

    expect(marcarMock).toHaveBeenCalledWith("a1");
    expect(push).toHaveBeenCalledWith("/clientes/c-a1");
    await waitFor(() => expect(result.current.contador).toBe(1));
  });

  it("rejeição de transporte ao marcar visto não impede a navegação nem vira rejeição não tratada (R171-03)", async () => {
    listarMock.mockResolvedValue({
      ok: true,
      data: { itens: [notificacao("a1")], proximoCursor: null },
    });
    marcarMock.mockRejectedValue(new TypeError("Failed to fetch"));
    const { result } = renderizar();
    act(() => result.current.aoAbrir());
    await waitFor(() => expect(result.current.notificacoes).toHaveLength(1));

    await act(() => result.current.aoSelecionar(result.current.notificacoes[0]));

    expect(push).toHaveBeenCalledWith("/clientes/c-a1");
    expect(modal.close).toHaveBeenCalled();
    expect(result.current.notificacoes[0].visto).toBe(false);
  });

  it("marcação com resultado de erro também navega", async () => {
    listarMock.mockResolvedValue({
      ok: true,
      data: { itens: [notificacao("a1")], proximoCursor: null },
    });
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    marcarMock.mockResolvedValue({ ok: false, error: { code: "INTERNAL", message: "x" } });
    const { result } = renderizar();
    act(() => result.current.aoAbrir());
    await waitFor(() => expect(result.current.notificacoes).toHaveLength(1));

    await act(() => result.current.aoSelecionar(result.current.notificacoes[0]));

    expect(push).toHaveBeenCalledWith("/clientes/c-a1");
    expect(console.error).toHaveBeenCalledWith(
      "Falha ao marcar a Notificação como vista",
      expect.objectContaining({ code: "INTERNAL" }),
    );
  });

  it("A → B no mesmo QueryClient: nada de A aparece para B (leitura lenta, falha e resposta antiga de A) (R171-01)", async () => {
    const client = new QueryClient();
    listarMock.mockResolvedValue({
      ok: true,
      data: { itens: [notificacao("notificacao-A")], proximoCursor: null },
    });
    const a = renderizar("user-a", client);
    await waitFor(() => expect(a.result.current.contador).toBe(2));
    act(() => a.result.current.aoAbrir());
    await waitFor(() => expect(a.result.current.notificacoes).toHaveLength(1));
    a.unmount();

    contarMock.mockResolvedValue({ ok: true, data: 0 });
    let falhar: (v: unknown) => void = () => {};
    listarMock.mockReturnValue(new Promise((resolve) => (falhar = resolve)));
    const b = renderizar("user-b", client);

    expect(b.result.current.contador).toBe(0);
    act(() => b.result.current.aoAbrir());
    expect(b.result.current.notificacoes).toHaveLength(0);
    await act(async () => falhar({ ok: false, error: { code: "INTERNAL", message: "x" } }));
    await waitFor(() => expect(b.result.current.estado).toBe("erro"));
    expect(b.result.current.notificacoes).toHaveLength(0);
    expect(b.result.current.contador).toBe(0);
  });

  it("clicar num notificacao já visto só navega", async () => {
    listarMock.mockResolvedValue({
      ok: true,
      data: { itens: [notificacao("a1", "2026-10-22T16:00:00.000Z")], proximoCursor: null },
    });
    const { result } = renderizar();
    act(() => result.current.aoAbrir());
    await waitFor(() => expect(result.current.notificacoes).toHaveLength(1));

    await act(() => result.current.aoSelecionar(result.current.notificacoes[0]));

    expect(marcarMock).not.toHaveBeenCalled();
    expect(push).toHaveBeenCalledWith("/clientes/c-a1");
  });

  it("'tentar de novo' relê a lista depois de uma falha", async () => {
    listarMock.mockResolvedValueOnce({ ok: false, error: { code: "INTERNAL", message: "x" } });
    const { result } = renderizar();
    act(() => result.current.aoAbrir());
    await waitFor(() => expect(result.current.estado).toBe("erro"));
    listarMock.mockResolvedValue({
      ok: true,
      data: { itens: [notificacao("a1")], proximoCursor: null },
    });

    act(() => result.current.aoTentarDeNovo());

    await waitFor(() => expect(result.current.estado).toBe("pronto"));
    expect(result.current.notificacoes).toHaveLength(1);
  });

  it("anuncia só quando o contador sobe depois da primeira leitura", async () => {
    jest.useFakeTimers();
    try {
      const { result } = renderizar();
      await act(async () => {
        await jest.advanceTimersByTimeAsync(0);
      });
      expect(result.current.contador).toBe(2);
      expect(result.current.anuncio).toBe("");

      contarMock.mockResolvedValue({ ok: true, data: 3 });
      await act(async () => {
        await jest.advanceTimersByTimeAsync(30_001);
      });
      expect(result.current.anuncio).toBe("3 notificações não vistas");

      contarMock.mockResolvedValue({ ok: true, data: 1 });
      await act(async () => {
        await jest.advanceTimersByTimeAsync(30_001);
      });
      expect(result.current.anuncio).toBe("");
    } finally {
      jest.useRealTimers();
    }
  });

  it("abrir o sino abre o modal uma vez só; fechar e selecionar o fecham", async () => {
    listarMock.mockResolvedValue({
      ok: true,
      data: { itens: [notificacao("a1")], proximoCursor: null },
    });
    const { result } = renderizar();

    act(() => result.current.aoAbrir());
    act(() => result.current.aoAbrir());
    expect(modal.showModal).toHaveBeenCalledTimes(1);

    act(() => result.current.aoFechar());
    expect(modal.close).toHaveBeenCalledTimes(1);

    act(() => result.current.aoAbrir());
    await waitFor(() => expect(result.current.notificacoes).toHaveLength(1));
    await act(() => result.current.aoSelecionar(result.current.notificacoes[0]));
    expect(modal.close).toHaveBeenCalledTimes(2);
  });
});
