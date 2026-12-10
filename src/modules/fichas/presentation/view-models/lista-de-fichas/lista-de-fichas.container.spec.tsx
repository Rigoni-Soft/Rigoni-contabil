import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ListaDeFichasContainer } from "./lista-de-fichas.container";

const useHookMock = jest.fn();

jest.mock("./use-lista-de-fichas.hook", () => ({
  useListaDeFichas: (iniciais: unknown) => useHookMock(iniciais),
}));

const hook = (parcial = {}) => ({
  fichas: [],
  tipo: "",
  estado: "",
  aoMudarTipo: jest.fn(),
  aoMudarEstado: jest.fn(),
  buscando: false,
  ...parcial,
});

describe("ListaDeFichasContainer", () => {
  it("entrega as iniciais ao hook e mostra os filtros com tipos e estados", () => {
    useHookMock.mockReturnValue(hook());

    render(<ListaDeFichasContainer iniciais={[]} />);

    expect(useHookMock).toHaveBeenCalledWith([]);
    expect(screen.getByRole("option", { name: "Abertura" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Aguardando confirmação" })).toBeInTheDocument();
  });

  it("escolher um tipo chama a função do hook", async () => {
    const aoMudarTipo = jest.fn();
    useHookMock.mockReturnValue(hook({ aoMudarTipo }));

    render(<ListaDeFichasContainer iniciais={[]} />);
    await userEvent.selectOptions(screen.getByLabelText("Tipo"), "baixa");

    expect(aoMudarTipo).toHaveBeenCalledWith("baixa");
  });
});
