import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { DesativarUsuario } from "./desativar-usuario.component";

function renderizar(props: Partial<React.ComponentProps<typeof DesativarUsuario>> = {}) {
  const callbacks = {
    aoPedirConfirmacao: jest.fn(),
    aoCancelar: jest.fn(),
    aoConfirmar: jest.fn(),
  };
  render(
    <DesativarUsuario
      nome="Jéssica"
      idDaLinha="linha"
      confirmando={false}
      pendente={false}
      {...callbacks}
      {...props}
    />,
  );
  return callbacks;
}

describe("DesativarUsuario", () => {
  it("Desativar só pede confirmação, não desativa", async () => {
    const { aoPedirConfirmacao, aoConfirmar } = renderizar();

    await userEvent.click(screen.getByRole("button", { name: "Desativar Jéssica" }));

    expect(aoPedirConfirmacao).toHaveBeenCalled();
    expect(aoConfirmar).not.toHaveBeenCalled();
  });

  it("em confirmação, mostra Confirmar e Cancelar", async () => {
    const { aoConfirmar, aoCancelar } = renderizar({ confirmando: true });

    await userEvent.click(screen.getByRole("button", { name: "Confirmar desativação de Jéssica" }));
    await userEvent.click(screen.getByRole("button", { name: "Cancelar desativação de Jéssica" }));

    expect(aoConfirmar).toHaveBeenCalled();
    expect(aoCancelar).toHaveBeenCalled();
  });

  it("ao pedir confirmação, pergunta e põe o foco em Cancelar", () => {
    renderizar({ confirmando: true });

    expect(screen.getByRole("alert")).toHaveTextContent("Desativar Jéssica?");
    expect(screen.getByRole("button", { name: "Cancelar desativação de Jéssica" })).toHaveFocus();
  });

  it("a pergunta descreve Confirmar e Cancelar; em curso, os dois ficam ocupados", () => {
    renderizar({ confirmando: true, pendente: true });

    for (const nome of ["Confirmar desativação de Jéssica", "Cancelar desativação de Jéssica"]) {
      const botao = screen.getByRole("button", { name: nome });
      expect(botao).toHaveAccessibleDescription(/Desativar Jéssica\?/);
      expect(botao).toHaveAttribute("aria-disabled", "true");
    }
    expect(screen.getByText("Desativando…")).toBeInTheDocument();
  });

  it("depois de cancelar, o foco volta a Desativar", () => {
    renderizar({ devolverFoco: true });

    expect(screen.getByRole("button", { name: "Desativar Jéssica" })).toHaveFocus();
  });

  it("desabilita Desativar enquanto pendente", () => {
    renderizar({ pendente: true });

    expect(screen.getByRole("button", { name: "Desativar Jéssica" })).toBeDisabled();
  });

  it("mostra o erro recebido num alerta, ligado ao botão", () => {
    renderizar({ erro: "Falhou." });

    expect(screen.getByRole("alert")).toHaveTextContent("Falhou.");
    expect(screen.getByRole("button", { name: "Desativar Jéssica" })).toHaveAccessibleDescription(
      "Falhou.",
    );
  });

  it("desativação pendente: Concluir desativação repete a ação direto, sem pedir confirmação", async () => {
    const { aoConfirmar, aoPedirConfirmacao } = renderizar({ desativacaoPendente: true });

    expect(screen.queryByRole("button", { name: "Desativar Jéssica" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Concluir desativação de Jéssica" }));

    expect(aoConfirmar).toHaveBeenCalled();
    expect(aoPedirConfirmacao).not.toHaveBeenCalled();
  });
});
