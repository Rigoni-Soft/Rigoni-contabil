import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ConfirmacaoEmLinha } from "./confirmacao-em-linha.component";

function renderizar({ emCurso = false, ocupado = false } = {}) {
  const callbacks = { onConfirmar: jest.fn(), onCancelar: jest.fn() };
  render(
    <ConfirmacaoEmLinha
      texto="Desativar Jéssica?"
      rotuloDoConfirmar="Confirmar"
      rotuloEmCurso="Desativando…"
      nomeDoConfirmar="Confirmar desativação de Jéssica"
      nomeDoCancelar="Cancelar desativação de Jéssica"
      emCurso={emCurso}
      ocupado={ocupado}
      {...callbacks}
    />,
  );
  return callbacks;
}

describe("ConfirmacaoEmLinha", () => {
  it("ocupada, o teclado não confirma nem cancela", async () => {
    const { onConfirmar, onCancelar } = renderizar({ ocupado: true });
    const usuario = userEvent.setup();

    expect(screen.getByRole("button", { name: "Cancelar desativação de Jéssica" })).toHaveFocus();
    await usuario.keyboard("{Enter}");
    await usuario.keyboard(" ");
    screen.getByRole("button", { name: "Confirmar desativação de Jéssica" }).focus();
    await usuario.keyboard("{Enter}");

    expect(onCancelar).not.toHaveBeenCalled();
    expect(onConfirmar).not.toHaveBeenCalled();
  });

  it("em curso, o nome acessível é o rótulo visível", () => {
    renderizar({ emCurso: true, ocupado: true });

    expect(screen.getByRole("button", { name: "Desativando…" })).toBeInTheDocument();
  });
});
