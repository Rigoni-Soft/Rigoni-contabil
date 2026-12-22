import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ApoioComAcao } from "./apoio-com-acao.component";

const montar = (props: Partial<React.ComponentProps<typeof ApoioComAcao>> = {}) =>
  render(
    <ApoioComAcao rotuloDaAcao="Fazer" ocupada={false} aoAcionar={jest.fn()} {...props}>
      Texto de apoio
    </ApoioComAcao>,
  );

describe("ApoioComAcao", () => {
  it("mostra o texto e aciona a ação ao clicar", async () => {
    const aoAcionar = jest.fn();
    montar({ aoAcionar });

    await userEvent.click(screen.getByRole("button", { name: "Fazer" }));

    expect(screen.getByText("Texto de apoio")).toBeInTheDocument();
    expect(aoAcionar).toHaveBeenCalledTimes(1);
  });

  it("ocupada troca o rótulo e bloqueia o clique", () => {
    montar({ ocupada: true });

    expect(screen.getByRole("button", { name: "Abrindo…" })).toHaveAttribute("aria-disabled");
  });

  it("mostra o erro quando há", () => {
    montar({ erro: "Não foi possível abrir." });

    expect(screen.getByText("Não foi possível abrir.")).toBeInTheDocument();
  });
});
