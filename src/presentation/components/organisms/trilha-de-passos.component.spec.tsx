import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { TrilhaDePassos } from "./trilha-de-passos.component";

const PASSOS = [
  { id: "empresa", rotulo: "Empresa", atual: true, pendente: true },
  { id: "endereco", rotulo: "Endereço", atual: false, pendente: false },
];

describe("TrilhaDePassos", () => {
  it("lista os passos com o indicador do que falta", () => {
    render(<TrilhaDePassos passos={PASSOS} aoEscolher={jest.fn()} />);

    const trilha = screen.getByRole("navigation", { name: "Passos do formulário" });
    expect(trilha).toHaveTextContent("Falta preencher");
    expect(trilha).toHaveTextContent("Sem pendência");
  });

  it("escolher um passo devolve o id, em qualquer ordem", async () => {
    const aoEscolher = jest.fn();
    render(<TrilhaDePassos passos={PASSOS} aoEscolher={aoEscolher} />);

    await userEvent.click(screen.getByRole("button", { name: /Endereço/ }));

    expect(aoEscolher).toHaveBeenCalledWith("endereco");
  });
});
