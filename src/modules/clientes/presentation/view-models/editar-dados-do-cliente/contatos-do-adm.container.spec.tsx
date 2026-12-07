import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { salvarContatoAction } from "../editar-cadastro-operacional/salvar-contato.actions";
import { definirTiposDoContatoAction } from "../editar-cadastro-operacional/tipos-de-envio.actions";
import { ContatosDoAdmContainer } from "./contatos-do-adm.container";

jest.mock("../editar-cadastro-operacional/salvar-contato.actions", () => ({
  salvarContatoAction: jest.fn(),
}));
jest.mock("../editar-cadastro-operacional/tipos-de-envio.actions", () => ({
  definirTiposDoContatoAction: jest.fn(),
}));

const salvar = jest.mocked(salvarContatoAction);
const CLIENTE = "c1c1c1c1-c1c1-4c1c-8c1c-c1c1c1c1c1c1";

describe("ContatosDoAdmContainer", () => {
  beforeEach(() => salvar.mockReset().mockResolvedValue({ ok: true, data: { id: "novo" } }));

  it("cadastra o Contato pela linha, sem Destinos de envio nem remoção", async () => {
    render(<ContatosDoAdmContainer clienteId={CLIENTE} contatos={[]} />);
    expect(screen.queryByText("Todos os envios")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Remover|Deixar de usar/ }),
    ).not.toBeInTheDocument();

    await userEvent.type(screen.getByLabelText(/Nome/), "Maria");
    await userEvent.type(screen.getByLabelText(/E-mail/), "maria@cliente.local");
    await userEvent.click(screen.getByRole("button", { name: "Salvar contato 1" }));

    expect(salvar).toHaveBeenCalledWith({
      clienteId: CLIENTE,
      contato: { id: undefined, nome: "Maria", telefone: "", email: "maria@cliente.local" },
    });
    expect(definirTiposDoContatoAction).not.toHaveBeenCalled();
  });

  it("deixa o ADM editar o Contato de outro Setor", async () => {
    render(
      <ContatosDoAdmContainer
        clienteId={CLIENTE}
        contatos={[{ id: "c9", nome: "João", telefone: "11987654321", email: "", donoSetor: "rh" }]}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Editar contato 1" }));

    expect(screen.getByLabelText(/Nome/)).toBeEnabled();
    expect(screen.getByLabelText(/Nome/)).not.toHaveAttribute("readonly");
  });
});
