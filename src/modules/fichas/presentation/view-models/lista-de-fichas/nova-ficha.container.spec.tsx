import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { NovaFichaContainer } from "./nova-ficha.container";

const useHookMock = jest.fn();

jest.mock("./use-nova-ficha.hook", () => ({ useNovaFicha: () => useHookMock() }));

describe("NovaFichaContainer", () => {
  it("o botão chama a criação do hook", async () => {
    const aoCriar = jest.fn();
    useHookMock.mockReturnValue({ pendente: false, aoCriar });

    render(<NovaFichaContainer />);
    await userEvent.click(screen.getByRole("button", { name: "Nova Ficha de abertura" }));

    expect(aoCriar).toHaveBeenCalledTimes(1);
  });
});
