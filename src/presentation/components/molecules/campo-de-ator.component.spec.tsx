import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { CampoDeAtor, type CampoDeAtorProps } from "./campo-de-ator.component";

const OPCOES = [
  { id: "a1", nome: "Ana Souza", detalhe: "Contábil · Funcionário" },
  { id: "a2", nome: "Ana Souza", detalhe: "Recepção · Líder de setor" },
];

function montar(sobrescritas: Partial<CampoDeAtorProps> = {}) {
  const props: CampoDeAtorProps = {
    termo: "ana",
    onTermoChange: jest.fn(),
    onKeyDown: jest.fn(),
    buscando: false,
    orientacao: "",
    opcoes: OPCOES,
    indiceAtivo: null,
    onDestacar: jest.fn(),
    onEscolher: jest.fn(),
    escolhido: null,
    onRemover: jest.fn(),
    idLista: "lista",
    idOpcao: (i) => `opcao-${i}`,
    ...sobrescritas,
  };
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

  it("escolhido: mostra o nome sem lista e remove devolvendo o foco ao campo", async () => {
    const props = montar({ escolhido: { id: "a1", nome: "Ana Souza" } });
    const campo = screen.getByLabelText("Ator");

    expect(campo).toHaveValue("Ana Souza");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

    await userEvent.setup().click(screen.getByRole("button", { name: "Remover ator" }));

    expect(props.onRemover).toHaveBeenCalledTimes(1);
    expect(campo).toHaveFocus();
  });
});
