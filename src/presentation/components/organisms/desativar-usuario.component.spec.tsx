import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { DesativarUsuario } from "./desativar-usuario.component";

function montar(sobrescritas: Partial<React.ComponentProps<typeof DesativarUsuario>> = {}) {
  const props: React.ComponentProps<typeof DesativarUsuario> = {
    painelId: "p",
    pendente: false,
    aoAbrir: jest.fn(),
    aoFechar: jest.fn(),
    aoConfirmar: jest.fn(),
    nome: "Jéssica",
    ehLider: false,
    desativacaoPendente: false,
    contagens: { clientesSoltos: 3, atendimentosDevolvidos: 1 },
    ...sobrescritas,
  };
  render(<DesativarUsuario {...props} />);
  return props;
}

const noModal = (name: string) => screen.getByRole("button", { name, hidden: true });

describe("DesativarUsuario", () => {
  it("mostra as contagens, sem aviso de Líder para Funcionário", () => {
    montar();

    expect(
      screen.getByText("Clientes que ficam sem responsável").nextElementSibling,
    ).toHaveTextContent("3");
    expect(
      screen.getByText("Atendimentos devolvidos à espera").nextElementSibling,
    ).toHaveTextContent("1");
    expect(screen.queryByText(/sem Líder ativo/)).not.toBeInTheDocument();
  });

  it("para Líder, avisa que o Setor ficará sem Líder ativo", () => {
    montar({ ehLider: true });

    expect(screen.getByText("O Setor ficará sem Líder ativo.")).toBeInTheDocument();
  });

  it("sem as contagens, não deixa confirmar", async () => {
    const props = montar({ contagens: undefined });

    expect(screen.getByText("Carregando contagens…")).toBeInTheDocument();
    await userEvent.click(noModal("Confirmar: desativar"), { pointerEventsCheck: 0 });
    expect(props.aoConfirmar).not.toHaveBeenCalled();
  });

  it("falha nas contagens aparece no lugar delas", () => {
    montar({ contagens: undefined, falhaNasContagens: "Não foi possível contar agora." });

    expect(screen.getByText("Não foi possível contar agora.")).toBeInTheDocument();
    expect(screen.queryByText("Carregando contagens…")).not.toBeInTheDocument();
  });

  it("com as contagens, confirma", async () => {
    const props = montar();

    await userEvent.click(noModal("Confirmar: desativar"));

    expect(props.aoConfirmar).toHaveBeenCalled();
  });

  it("desativação pendente oferece concluir", () => {
    montar({ desativacaoPendente: true });

    expect(screen.getByRole("button", { name: "Concluir desativação" })).toBeInTheDocument();
  });
});
