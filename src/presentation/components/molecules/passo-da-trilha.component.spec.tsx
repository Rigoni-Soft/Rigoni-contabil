import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { PassoDaTrilha } from "./passo-da-trilha.component";

describe("PassoDaTrilha", () => {
  it("diz se falta preencher e marca o passo atual", () => {
    const { rerender } = render(
      <PassoDaTrilha rotulo="Empresa" atual pendente aoEscolher={jest.fn()} />,
    );

    const botao = screen.getByRole("button", { name: /Empresa/ });
    expect(botao).toHaveAttribute("aria-current", "step");
    expect(botao).toHaveTextContent("Falta preencher");

    rerender(
      <PassoDaTrilha rotulo="Empresa" atual={false} pendente={false} aoEscolher={jest.fn()} />,
    );
    expect(screen.getByRole("button")).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("button")).toHaveTextContent("Sem pendência");
  });

  it("clicar escolhe o passo", async () => {
    const aoEscolher = jest.fn();
    render(
      <PassoDaTrilha rotulo="Endereço" atual={false} pendente={false} aoEscolher={aoEscolher} />,
    );

    await userEvent.click(screen.getByRole("button", { name: /Endereço/ }));

    expect(aoEscolher).toHaveBeenCalledTimes(1);
  });
});
