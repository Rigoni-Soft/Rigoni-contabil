import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { PassoContatos } from "./passo-contatos.component";

const ANA = { nome: "Ana", telefone: "11999990000", email: "" };

describe("PassoContatos", () => {
  it("sem contatos, diz que não há nenhum e permite adicionar", async () => {
    const aoMudar = jest.fn();
    render(<PassoContatos valores={{ contatos: [] }} aoMudar={aoMudar} />);

    expect(screen.getByText("Nenhum contato informado.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Adicionar contato" }));

    expect(aoMudar).toHaveBeenCalledWith([{ nome: "", telefone: "", email: "" }]);
  });

  it("editar um campo devolve a lista com só aquele contato alterado", async () => {
    const aoMudar = jest.fn();
    render(<PassoContatos valores={{ contatos: [ANA, ANA] }} aoMudar={aoMudar} />);

    await userEvent.type(screen.getAllByLabelText("E-mail")[1], "a");

    expect(aoMudar).toHaveBeenLastCalledWith([ANA, { ...ANA, email: "a" }]);
  });

  it("remover tira só o contato escolhido", async () => {
    const aoMudar = jest.fn();
    render(
      <PassoContatos valores={{ contatos: [ANA, { ...ANA, nome: "Bia" }] }} aoMudar={aoMudar} />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Remover contato 1" }));

    expect(aoMudar).toHaveBeenCalledWith([{ ...ANA, nome: "Bia" }]);
  });
});
