import { createElement, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";

import { criarFichaDeTransferenciaAction } from "@/modules/fichas/presentation/view-models/fichas/fichas.actions";

import { useNovaTransferencia } from "./use-nova-transferencia.hook";

const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(QueryClientProvider, { client: new QueryClient() }, children);
const push = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
jest.mock("@/modules/fichas/presentation/view-models/fichas/fichas.actions", () => ({
  criarFichaDeTransferenciaAction: jest.fn(),
}));

const FICHA = "9f1c9c6e-9d1a-4c9a-8b1e-2e2a4a5b6c7d";

beforeEach(() => {
  push.mockReset();
  jest.mocked(criarFichaDeTransferenciaAction).mockReset();
});

async function abrirCom(cnpj: string) {
  const { result } = renderHook(() => useNovaTransferencia(), { wrapper });
  act(() => result.current.aoMudarCnpj(cnpj));
  await act(async () => result.current.aoAbrir());
  return result;
}

describe("useNovaTransferencia", () => {
  it("abre o formulário criado", async () => {
    jest
      .mocked(criarFichaDeTransferenciaAction)
      .mockResolvedValue({ ok: true, data: { id: FICHA } });

    const result = await abrirCom("11.222.333/0001-81");

    expect(criarFichaDeTransferenciaAction).toHaveBeenCalledWith({ cnpj: "11.222.333/0001-81" });
    expect(push).toHaveBeenCalledWith(`/admin/formularios/${FICHA}`);
    expect(result.current.erro).toBeUndefined();
    expect(result.current.abrindo).toBe(false);
  });

  it("CNPJ inválido nem chega ao servidor", async () => {
    const result = await abrirCom("11.111.111/1111-11");

    expect(criarFichaDeTransferenciaAction).not.toHaveBeenCalled();
    expect(result.current.erro).toBe("Informe um CNPJ válido.");
  });

  it("CNPJ de Cliente mostra a recusa com o caminho para o Cliente, e digitar limpa", async () => {
    jest.mocked(criarFichaDeTransferenciaAction).mockResolvedValue({
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Já existe um Cliente com este CNPJ.",
        fields: { clienteId: ["c-1"] },
      },
    });

    const result = await abrirCom("11.222.333/0001-81");

    expect(push).not.toHaveBeenCalled();
    expect(result.current.erro).toBe("Já existe um Cliente com este CNPJ.");
    expect(result.current.atalho).toEqual({ href: "/clientes/c-1", rotulo: "Abrir o Cliente" });
    act(() => result.current.aoMudarCnpj("11.222.333/0001-8"));
    expect(result.current.erro).toBeUndefined();
    expect(result.current.atalho).toBeUndefined();
  });

  it("falha de rede vira mensagem e destrava o botão", async () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    jest.mocked(criarFichaDeTransferenciaAction).mockRejectedValue(new TypeError("fetch"));

    const result = await abrirCom("11.222.333/0001-81");

    expect(result.current.erro).toContain("Sem conexão");
    expect(result.current.abrindo).toBe(false);
  });
});
