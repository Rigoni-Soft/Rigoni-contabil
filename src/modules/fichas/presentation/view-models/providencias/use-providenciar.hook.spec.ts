import { act, renderHook } from "@testing-library/react";

import { useProvidenciar, type EntradaDoProvidenciar } from "./use-providenciar.hook";

const push = jest.fn();
const refresh = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh }) }));
const mutateAsync = jest.fn();
jest.mock("./providencias.queries", () => ({
  useMarcarProvidenciaMutation: () => ({ mutateAsync }),
}));

const item = (chave: string, nome: string) => ({
  chave,
  nome,
  estado: "a_fazer",
  data: null,
  observacao: null,
  valor: null,
  tipoDeValor: null,
  documento: null,
  acessoAPortal: false,
  setorDoAcesso: null,
  responsavel: null,
  marcadoEm: null,
});
const entrada: EntradaDoProvidenciar = {
  alvo: { clienteId: "c1" },
  itens: [item("alvara", "Alvará"), item("bombeiros", "Bombeiros")],
  setores: [],
  voltarHref: "/clientes/c1",
};

function marcarComoFeito() {
  const { result } = renderHook(() => useProvidenciar(entrada));
  act(() => result.current.formulario.grupos[0].providencias[1].aoMudar({ estado: "feito" }));
  return result;
}

describe("useProvidenciar", () => {
  beforeEach(() => jest.clearAllMocks());

  it("grava só o que mudou e volta", async () => {
    mutateAsync.mockResolvedValue({ ok: true });
    const result = marcarComoFeito();

    await act(async () => result.current.formulario.aoSalvar());

    expect(mutateAsync).toHaveBeenCalledTimes(1);
    expect(mutateAsync.mock.calls[0][0].marca).toMatchObject({
      chave: "bombeiros",
      estado: "feito",
    });
    expect(push).toHaveBeenCalledWith("/clientes/c1");
  });

  it("desfazer depois de gravar grava de novo, mesmo antes de a página recarregar", async () => {
    mutateAsync.mockResolvedValue({ ok: true });
    const result = marcarComoFeito();
    await act(async () => {
      await result.current.gravar();
    });

    act(() => result.current.formulario.grupos[0].providencias[1].aoMudar({ estado: "a_fazer" }));
    await act(async () => {
      await result.current.gravar();
    });

    expect(mutateAsync).toHaveBeenCalledTimes(2);
    expect(mutateAsync.mock.calls[1][0].marca).toMatchObject({
      chave: "bombeiros",
      estado: "a_fazer",
    });
  });

  it("recusa fica na tela, com o nome da providência", async () => {
    mutateAsync.mockResolvedValue({ ok: false, error: { message: "Data inválida." } });
    const result = marcarComoFeito();

    await act(async () => result.current.formulario.aoSalvar());

    expect(result.current.formulario.erro).toBe("Bombeiros: Data inválida.");
    expect(push).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("falha de rede no meio diz o que já foi salvo e não recarrega", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    mutateAsync.mockResolvedValueOnce({ ok: true }).mockRejectedValueOnce(new Error("rede"));
    const result = marcarComoFeito();
    act(() => result.current.formulario.grupos[0].providencias[0].aoMudar({ estado: "feito" }));

    await act(async () => result.current.formulario.aoSalvar());

    expect(result.current.formulario.erro).toMatch(/^Já salvas: Alvará\. /);
    expect(refresh).not.toHaveBeenCalled();
  });

  it("falha no meio diz o que já foi salvo e recarrega", async () => {
    mutateAsync
      .mockResolvedValueOnce({ ok: true })
      .mockResolvedValueOnce({ ok: false, error: { message: "Data inválida." } });
    const result = marcarComoFeito();
    act(() => result.current.formulario.grupos[0].providencias[0].aoMudar({ estado: "feito" }));

    await act(async () => result.current.formulario.aoSalvar());

    expect(result.current.formulario.erro).toBe("Já salvas: Alvará. Bombeiros: Data inválida.");
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(push).not.toHaveBeenCalled();
  });
});
