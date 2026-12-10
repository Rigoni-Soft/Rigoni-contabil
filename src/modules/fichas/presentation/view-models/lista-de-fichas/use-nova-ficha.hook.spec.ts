import { act, renderHook } from "@testing-library/react";

import { criarFichaDeAberturaAction } from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";

import { useNovaFicha } from "./use-nova-ficha.hook";

const push = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
jest.mock("@/modules/fichas/presentation/view-models/fichas/fichas.actions", () => ({
  criarFichaDeAberturaAction: jest.fn(),
}));

beforeEach(() => {
  push.mockReset();
  jest.mocked(criarFichaDeAberturaAction).mockReset();
});

describe("useNovaFicha", () => {
  it("cria a Ficha e abre o assistente", async () => {
    jest.mocked(criarFichaDeAberturaAction).mockResolvedValue({ ok: true, data: { id: "f1" } });
    const { result } = renderHook(() => useNovaFicha());

    await act(async () => result.current.aoCriar());

    expect(push).toHaveBeenCalledWith("/fichas/f1");
  });

  it("recusa do servidor mostra a mensagem e não navega", async () => {
    jest
      .mocked(criarFichaDeAberturaAction)
      .mockResolvedValue({ ok: false, error: { code: "FORBIDDEN", message: "Sem permissão." } });
    const { result } = renderHook(() => useNovaFicha());

    await act(async () => result.current.aoCriar());

    expect(result.current.erro).toBe("Sem permissão.");
    expect(push).not.toHaveBeenCalled();
    expect(result.current.pendente).toBe(false);
  });

  it("falha inesperada solta o botão e diz a causa", async () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    jest.mocked(criarFichaDeAberturaAction).mockRejectedValue(new TypeError("Failed to fetch"));
    const { result } = renderHook(() => useNovaFicha());

    await act(async () => result.current.aoCriar());

    expect(result.current.erro).toMatch(/Sem conexão com o servidor/);
    expect(console.error).toHaveBeenCalled();
    expect(result.current.pendente).toBe(false);
  });
});
