import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { AlterarPapelContainer } from "./alterar-papel.container";

const useHookMock = jest.fn();

jest.mock("./use-alterar-papel.hook", () => ({
  useAlterarPapel: (...args: unknown[]) => useHookMock(...args),
}));

describe("AlterarPapelContainer", () => {
  it("liga o hook do usuário à View", async () => {
    const aoAbrir = jest.fn();
    useHookMock.mockReturnValue({ painelId: "p", pendente: false, aoAbrir });
    render(<AlterarPapelContainer usuarioId="u1" nome="Jéssica" papel="funcionario" />);

    await userEvent.click(screen.getByRole("button", { name: "Promover" }));

    expect(useHookMock).toHaveBeenCalledWith("u1", "lider_setor", "Jéssica");
    expect(aoAbrir).toHaveBeenCalled();
  });
});
