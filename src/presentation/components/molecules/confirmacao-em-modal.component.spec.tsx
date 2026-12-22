import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ConfirmacaoEmModal } from "./confirmacao-em-modal.component";

describe("ConfirmacaoEmModal", () => {
  it("impedido, o confirmar fica focável e não age; Cancelar segue valendo", async () => {
    const aoConfirmar = jest.fn();
    const aoFechar = jest.fn();
    render(
      <ConfirmacaoEmModal
        painelId="p"
        titulo="Desativar pessoa"
        rotulo="Desativar"
        rotuloEmCurso="Desativando…"
        variante="destructive"
        pendente={false}
        impedido
        dicaDoImpedimento="Escreva o motivo para confirmar."
        aoAbrir={jest.fn()}
        aoFechar={aoFechar}
        aoConfirmar={aoConfirmar}
      >
        corpo
      </ConfirmacaoEmModal>,
    );
    const confirmar = screen.getByRole("button", { name: "Confirmar: desativar", hidden: true });

    await userEvent.click(confirmar, { pointerEventsCheck: 0 });
    await userEvent.click(screen.getByRole("button", { name: "Cancelar", hidden: true }));

    expect(confirmar).toHaveAttribute("aria-disabled", "true");
    expect(confirmar).toHaveAccessibleDescription("Escreva o motivo para confirmar.");
    expect(aoConfirmar).not.toHaveBeenCalled();
    expect(aoFechar).toHaveBeenCalled();
  });
});
