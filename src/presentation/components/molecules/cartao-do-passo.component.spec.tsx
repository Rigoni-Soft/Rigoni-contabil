import { render, screen } from "@testing-library/react";

import { CartaoDoPasso } from "./cartao-do-passo.component";

describe("CartaoDoPasso", () => {
  it("abre com a nota de obrigatório, o título e o apoio", () => {
    render(
      <CartaoDoPasso titulo="Empresa" apoio="Até três opções.">
        <span>campo</span>
      </CartaoDoPasso>,
    );

    expect(screen.getByText(/são obrigatórios/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Empresa" })).toBeInTheDocument();
    expect(screen.getByText("Até três opções.")).toBeInTheDocument();
    expect(screen.getByText("campo")).toBeInTheDocument();
  });
});
