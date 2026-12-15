import { render, screen } from "@testing-library/react";

import { FichaPage } from "./ficha.page";

describe("FichaPage", () => {
  it("monta a trilha, o passo e a linha do tempo, com o voltar à lista", () => {
    render(
      <FichaPage
        header={<header>cabeçalho</header>}
        titulo="Formulário de abertura"
        voltarHref="/fichas"
        trilha={<nav>trilha</nav>}
        passo={<p>passo</p>}
        linhaDoTempo={<p>tempo</p>}
      />,
    );

    expect(screen.getByRole("heading", { name: "Formulário de abertura" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Voltar/ })).toHaveAttribute("href", "/fichas");
    for (const texto of ["trilha", "passo", "tempo"]) {
      expect(screen.getByText(texto)).toBeInTheDocument();
    }
  });
});
