import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { BotaoOcupado } from "./botao-ocupado.component";

describe("BotaoOcupado", () => {
  it("em curso, troca o rótulo e não aciona", async () => {
    const aoAcionar = jest.fn();
    render(<BotaoOcupado ocupado aoAcionar={aoAcionar} rotulo="Gerar" rotuloEmCurso="Gerando…" />);

    await userEvent.click(screen.getByRole("button", { name: "Gerando…" }));

    expect(aoAcionar).not.toHaveBeenCalled();
  });
});
