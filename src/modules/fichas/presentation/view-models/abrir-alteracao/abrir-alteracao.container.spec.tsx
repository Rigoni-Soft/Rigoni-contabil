import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { AbrirAlteracaoContainer } from "./abrir-alteracao.container";
import { useAbrirAlteracao } from "./use-abrir-alteracao.hook";

jest.mock("./use-abrir-alteracao.hook", () => ({ useAbrirAlteracao: jest.fn() }));

describe("AbrirAlteracaoContainer", () => {
  it("entrega o Cliente ao hook e abre ao clicar", async () => {
    const aoAbrir = jest.fn();
    jest.mocked(useAbrirAlteracao).mockReturnValue({ aoAbrir, abrindo: false, erro: undefined });
    render(<AbrirAlteracaoContainer clienteId="c-1" />);

    await userEvent.click(screen.getByRole("button", { name: "Abrir formulário de alteração" }));

    expect(useAbrirAlteracao).toHaveBeenCalledWith("c-1");
    expect(aoAbrir).toHaveBeenCalledTimes(1);
  });
});
