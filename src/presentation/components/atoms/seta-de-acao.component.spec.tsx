import { render, screen } from "@testing-library/react";

import { SetaDeAcao } from "./seta-de-acao.component";

describe("SetaDeAcao", () => {
  it("desenha a seta separada do texto e fora da leitura de tela", () => {
    render(
      <p>
        Ver setor
        <SetaDeAcao />
      </p>,
    );

    const seta = screen.getByText("→");
    expect(seta).toHaveAttribute("aria-hidden", "true");
    expect(seta.parentElement).toHaveTextContent("Ver setor →");
  });
});
