import { render, screen } from "@testing-library/react";

import { FichaProviderContainer } from "./ficha-provider.container";
import { useFichaDoContexto } from "./ficha.context";

const useHookMock = jest.fn();

jest.mock("./use-ficha.hook", () => ({ useFicha: (ficha: unknown) => useHookMock(ficha) }));

function Leitor() {
  return <p>{useFichaDoContexto().passoAtual}</p>;
}

describe("FichaProviderContainer", () => {
  it("entrega a Ficha ao hook e o resultado dele ao contexto", () => {
    useHookMock.mockReturnValue({ passoAtual: "endereco" });
    const ficha = {
      id: "f1",
      estado: "rascunho",
      passos: {},
      veValores: true,
      acoes: {
        editar: true,
        enviar: true,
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
      },
    };

    render(
      <FichaProviderContainer ficha={ficha}>
        <Leitor />
      </FichaProviderContainer>,
    );

    expect(useHookMock).toHaveBeenCalledWith(ficha);
    expect(screen.getByText("endereco")).toBeInTheDocument();
  });

  it("ler o contexto fora do provedor é erro de programação", () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);

    expect(() => render(<Leitor />)).toThrow("fora do FichaProvider");
  });
});
