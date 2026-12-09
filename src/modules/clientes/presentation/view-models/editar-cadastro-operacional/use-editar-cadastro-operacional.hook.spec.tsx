import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";

import { cadastroOperacionalDeTeste } from "../../../../../../test-support/cadastro-de-teste";
import { useEditarCadastroOperacional } from "./use-editar-cadastro-operacional.hook";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }),
}));
jest.mock("@/main/clientes.factory", () => ({}));

const dados = cadastroOperacionalDeTeste();

function abrir() {
  const client = new QueryClient();
  return renderHook(
    () =>
      useEditarCadastroOperacional({
        dados,
        ator: { papel: "admin", setor: "administrativo" },
        readOnly: false,
        podeAtribuirResponsavel: false,
      }),
    {
      wrapper: ({ children }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    },
  );
}

describe("useEditarCadastroOperacional", () => {
  it("edição pendente nos dados do Cliente vira motivo de bloqueio até ser desfeita", () => {
    const { result } = abrir();
    expect(result.current.view?.motivoDosDados).toBeUndefined();

    act(() => result.current.aoMudarPendenciaDosDados(true));

    expect(result.current.view?.motivoDosDados).toBe(
      "Salve ou cancele os dados do Cliente para salvar o cadastro.",
    );

    act(() => result.current.aoMudarPendenciaDosDados(false));

    expect(result.current.view?.motivoDosDados).toBeUndefined();
  });
});
