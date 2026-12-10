import { render, screen, within } from "@testing-library/react";

import { LinhaDeFicha } from "./linha-de-ficha.component";

describe("LinhaDeFicha", () => {
  it("mostra nome, tipo, estado e abre a Ficha", () => {
    render(
      <ul>
        <LinhaDeFicha
          href="/fichas/abc"
          nome="Padaria Pão Quente Ltda"
          tipo="Abertura"
          estado="Rascunho"
          atualizadaEm="10/12/2026 10:00"
        />
      </ul>,
    );

    const linha = screen.getByRole("link", { name: /Padaria Pão Quente Ltda/ });
    expect(linha).toHaveAttribute("href", "/fichas/abc");
    expect(linha).toHaveTextContent("Abertura · atualizada em 10/12/2026 10:00");
    expect(within(linha).getByText("Rascunho")).toBeInTheDocument();
  });
});
