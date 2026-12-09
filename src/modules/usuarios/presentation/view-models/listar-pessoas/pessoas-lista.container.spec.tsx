import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { PessoasListaContainer } from "./pessoas-lista.container";

const useHookMock = jest.fn();

jest.mock("./use-pessoas-lista.hook", () => ({
  usePessoasLista: (iniciais: unknown) => useHookMock(iniciais),
}));

describe("PessoasListaContainer", () => {
  it("entrega as iniciais ao hook e o resultado dele à View", () => {
    useHookMock.mockReturnValue({
      pessoas: [],
      termo: "bia",
      setor: "",
      situacao: "",
      aoMudarTermo: jest.fn(),
      aoMudarSetor: jest.fn(),
      aoMudarSituacao: jest.fn(),
      buscando: false,
    });

    render(<PessoasListaContainer iniciais={[]} rotulosDeSetor={{ rh: "RH" }} />);

    expect(useHookMock).toHaveBeenCalledWith([]);
    expect(screen.getByLabelText("Buscar por nome")).toHaveValue("bia");
    expect(screen.getByRole("option", { name: "RH" })).toBeInTheDocument();
  });

  it("digitar na busca chama a função do hook", async () => {
    const aoMudarTermo = jest.fn();
    useHookMock.mockReturnValue({
      pessoas: [],
      termo: "",
      setor: "",
      situacao: "",
      aoMudarTermo,
      aoMudarSetor: jest.fn(),
      aoMudarSituacao: jest.fn(),
      buscando: false,
    });

    render(<PessoasListaContainer iniciais={[]} rotulosDeSetor={{ rh: "RH" }} />);
    await userEvent.type(screen.getByLabelText("Buscar por nome"), "b");

    expect(aoMudarTermo).toHaveBeenCalledWith("b");
  });
});
