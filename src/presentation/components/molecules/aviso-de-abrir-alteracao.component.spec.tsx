import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { AvisoDeAbrirAlteracao } from "./aviso-de-abrir-alteracao.component";

describe("AvisoDeAbrirAlteracao", () => {
  it("abre o formulário ao clicar, uma vez só enquanto abre", async () => {
    const aoAbrir = jest.fn();
    const { rerender } = render(<AvisoDeAbrirAlteracao aoAbrir={aoAbrir} abrindo={false} />);

    await userEvent.click(screen.getByRole("button", { name: "Abrir formulário de alteração" }));
    rerender(<AvisoDeAbrirAlteracao aoAbrir={aoAbrir} abrindo />);
    await userEvent.click(screen.getByRole("button", { name: "Abrindo…" }));

    expect(aoAbrir).toHaveBeenCalledTimes(1);
  });

  it("explica por que os dados não se editam direto e mostra o erro", () => {
    render(<AvisoDeAbrirAlteracao aoAbrir={jest.fn()} abrindo={false} erro="Não foi possível." />);

    expect(screen.getByText(/só mudam por formulário de alteração/)).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível.");
  });
});
