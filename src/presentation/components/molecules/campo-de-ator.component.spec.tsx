import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { campoDeAtorDeTeste } from "../../../../test-support/campo-de-ator-de-teste";
import { CampoDeAtor, type CampoDeAtorProps } from "./campo-de-ator.component";

const OPCOES = [
  { id: "a1", nome: "Ana Souza", detalhe: "Contábil · Funcionário" },
  { id: "a2", nome: "Ana Souza", detalhe: "Recepção · Líder de setor" },
];

function montar(sobrescritas: Partial<CampoDeAtorProps> = {}) {
  const props = campoDeAtorDeTeste({
    termo: "ana",
    onTermoChange: jest.fn(),
    onKeyDown: jest.fn(),
    onAbrir: jest.fn(),
    onFechar: jest.fn(),
    opcoes: OPCOES,
    onDestacar: jest.fn(),
    onEscolher: jest.fn(),
    onRemover: jest.fn(),
    ...sobrescritas,
  });
  render(<CampoDeAtor {...props} />);
  return props;
}

describe("CampoDeAtor", () => {
  it("lista os usuários com Setor e Papel, para distinguir nomes parecidos", () => {
    montar();

    expect(screen.getByRole("combobox", { name: "Ator" })).toHaveAttribute("aria-expanded", "true");
    const opcoes = screen.getAllByRole("option");
    expect(opcoes.map((o) => o.textContent)).toEqual([
      "Ana SouzaContábil · Funcionário",
      "Ana SouzaRecepção · Líder de setor",
    ]);
  });

  it("clicar numa opção escolhe o ator pelo id", async () => {
    const props = montar();

    await userEvent.setup().click(screen.getAllByRole("option")[1]);

    expect(props.onEscolher).toHaveBeenCalledWith("a2");
  });

  it("orienta a digitar mais quando não há lista", () => {
    montar({ termo: "an", opcoes: [], orientacao: "Digite ao menos 3 letras." });

    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(screen.getAllByText("Digite ao menos 3 letras.").length).toBeGreaterThan(0);
  });

  it("o erro fica ligado ao campo: aria-invalid e aria-describedby apontam para a mensagem", () => {
    montar({ erro: "Identificador de ator inválido." });

    const campo = screen.getByLabelText("Ator");
    expect(campo).toHaveAttribute("aria-invalid", "true");
    expect(campo).toHaveAccessibleDescription("Identificador de ator inválido.");
  });

  it("o campo não aceita termo maior do que a busca aceita", () => {
    montar();

    expect(screen.getByLabelText("Ator")).toHaveAttribute("maxlength", "80");
  });

  it("escolhido: mostra o nome sem lista e pede a remoção", async () => {
    const props = montar({ escolhido: { id: "a1", nome: "Ana Souza" } });
    const campo = screen.getByLabelText("Ator");

    expect(campo).toHaveValue("Ana Souza");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Ator" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(screen.getByRole("status")).toHaveTextContent("Ana Souza selecionado.");

    await userEvent.setup().click(screen.getByRole("button", { name: "Remover ator" }));

    expect(props.onRemover).toHaveBeenCalledTimes(1);
  });
});
