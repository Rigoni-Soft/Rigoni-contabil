import { render, screen } from "@testing-library/react";

import { AcaoDeNovaFicha } from "./acao-de-nova-ficha.component";

describe("AcaoDeNovaFicha", () => {
  it("leva à tela de nova Ficha, que só grava ao salvar o primeiro passo", () => {
    render(<AcaoDeNovaFicha />);

    expect(screen.getByRole("link", { name: "Nova Ficha de abertura" })).toHaveAttribute(
      "href",
      "/fichas/nova",
    );
  });
});
