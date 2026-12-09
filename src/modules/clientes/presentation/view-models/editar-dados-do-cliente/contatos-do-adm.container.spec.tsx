import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ContatosDoAdmContainer } from "./contatos-do-adm.container";
import { useContatosDoAdm } from "./use-contatos-do-adm.hook";

jest.mock("./use-contatos-do-adm.hook", () => ({ useContatosDoAdm: jest.fn() }));

describe("ContatosDoAdmContainer", () => {
  it("entrega o hook à View e a ação do usuário chama o hook", async () => {
    const onAdicionar = jest.fn();
    jest.mocked(useContatosDoAdm).mockReturnValue({
      errors: {},
      contatos: [],
      onAdicionar,
      linhas: { aviso: "Aviso vindo do hook", avisoVez: 0 },
    } as unknown as ReturnType<typeof useContatosDoAdm>);
    render(<ContatosDoAdmContainer clienteId="c1" contatos={[]} />);

    expect(useContatosDoAdm).toHaveBeenCalledWith("c1", []);
    expect(screen.getByText("Aviso vindo do hook")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /Adicionar contato/ }));

    expect(onAdicionar).toHaveBeenCalled();
  });
});
