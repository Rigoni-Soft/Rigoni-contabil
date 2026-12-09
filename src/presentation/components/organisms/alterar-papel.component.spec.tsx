import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { AlterarPapel } from "./alterar-papel.component";

function montar(sobrescritas: Partial<React.ComponentProps<typeof AlterarPapel>> = {}) {
  const props: React.ComponentProps<typeof AlterarPapel> = {
    painelId: "p",
    pendente: false,
    aoAbrir: jest.fn(),
    aoFechar: jest.fn(),
    aoConfirmar: jest.fn(),
    nome: "Jéssica",
    papelAlvo: "lider_setor",
    ...sobrescritas,
  };
  render(<AlterarPapel {...props} />);
  return props;
}

const noModal = (name: string) => screen.getByRole("button", { name, hidden: true });

describe("AlterarPapel", () => {
  it.each([
    ["lider_setor", "Promover", /passa a liderar/],
    ["funcionario", "Rebaixar", /fica sem Líder ativo/],
  ] as const)(
    "para %s oferece %s e explica a consequência no modal",
    (papelAlvo, rotulo, texto) => {
      montar({ papelAlvo });

      expect(screen.getByRole("button", { name: rotulo })).toBeInTheDocument();
      expect(screen.getByText(texto)).toBeInTheDocument();
    },
  );

  it("o botão abre o modal e só a confirmação troca o papel", async () => {
    const props = montar();

    await userEvent.click(screen.getByRole("button", { name: "Promover" }));
    expect(props.aoAbrir).toHaveBeenCalled();
    expect(props.aoConfirmar).not.toHaveBeenCalled();

    await userEvent.click(noModal("Confirmar: promover"));
    expect(props.aoConfirmar).toHaveBeenCalled();
  });

  it("em curso, diz o que está fazendo e ignora clique", async () => {
    const props = montar({ pendente: true });

    expect(noModal("Promovendo…")).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(noModal("Cancelar"), { pointerEventsCheck: 0 });
    expect(props.aoFechar).not.toHaveBeenCalled();
  });

  it("mostra o erro recebido dentro do modal", () => {
    montar({ erro: "O setor já tem Líder ativo." });

    expect(screen.getByText("O setor já tem Líder ativo.")).toBeInTheDocument();
  });
});
