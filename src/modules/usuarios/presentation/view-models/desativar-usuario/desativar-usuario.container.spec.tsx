import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { DesativarUsuarioContainer } from "./desativar-usuario.container";

const useHookMock = jest.fn();

jest.mock("./use-desativar-usuario.hook", () => ({
  useDesativarUsuario: (id: string, nome: string) => useHookMock(id, nome),
}));

describe("DesativarUsuarioContainer", () => {
  it("liga o hook do usuário à View", async () => {
    const aoAbrir = jest.fn();
    useHookMock.mockReturnValue({ painelId: "p", pendente: false, aoAbrir });
    render(
      <DesativarUsuarioContainer
        usuarioId="u1"
        nome="Jéssica"
        ehLider={false}
        desativacaoPendente={false}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Desativar" }));

    expect(useHookMock).toHaveBeenCalledWith("u1", "Jéssica");
    expect(aoAbrir).toHaveBeenCalled();
  });
});
