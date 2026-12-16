import { act, renderHook } from "@testing-library/react";

import { useProvidenciar, type EntradaDoProvidenciar } from "./use-providenciar.hook";

const push = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh: jest.fn() }) }));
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
  act(() => result.current.grupos[0].providencias[1].aoMudar({ estado: "feito" }));
  return result;
}

describe("useProvidenciar", () => {
  beforeEach(() => jest.clearAllMocks());

  it("grava só o que mudou e volta", async () => {
    mutateAsync.mockResolvedValue({ ok: true });
    const result = marcarComoFeito();

    await act(async () => result.current.aoSalvar());

    expect(mutateAsync).toHaveBeenCalledTimes(1);
    expect(mutateAsync.mock.calls[0][0].marca).toMatchObject({
      chave: "bombeiros",
      estado: "feito",
    });
    expect(push).toHaveBeenCalledWith("/clientes/c1");
  });

  it("recusa fica na tela, com o nome da providência", async () => {
    mutateAsync.mockResolvedValue({ ok: false, error: { message: "Data inválida." } });
    const result = marcarComoFeito();

    await act(async () => result.current.aoSalvar());

    expect(result.current.erro).toBe("Bombeiros: Data inválida.");
    expect(push).not.toHaveBeenCalled();
  });
});
