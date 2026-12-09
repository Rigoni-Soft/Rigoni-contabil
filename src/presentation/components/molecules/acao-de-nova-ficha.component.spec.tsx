import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { AcaoDeNovaFicha } from "./acao-de-nova-ficha.component";

describe("AcaoDeNovaFicha", () => {
  it("o botão cria a Ficha", async () => {
    const aoCriar = jest.fn();
    render(<AcaoDeNovaFicha pendente={false} aoCriar={aoCriar} />);

    await userEvent.click(screen.getByRole("button", { name: "Nova Ficha de abertura" }));

    expect(aoCriar).toHaveBeenCalledTimes(1);
  });

  it("em andamento fica inativo (aria-disabled) e não cria de novo", async () => {
    const aoCriar = jest.fn();
    render(<AcaoDeNovaFicha pendente aoCriar={aoCriar} />);

    const botao = screen.getByRole("button", { name: "Criando…" });
    await userEvent.click(botao);

    expect(botao).toHaveAttribute("aria-disabled", "true");
    expect(aoCriar).not.toHaveBeenCalled();
  });

  it("mostra o erro", () => {
    render(<AcaoDeNovaFicha pendente={false} erro="Não foi possível criar." aoCriar={jest.fn()} />);

    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível criar.");
  });
});
