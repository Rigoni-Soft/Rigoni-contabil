import { render, screen } from "@testing-library/react";

import { SocietarioPage } from "./societario.page";

describe("SocietarioPage", () => {
  it("mostra o título, os cards e a lista", () => {
    render(
      <SocietarioPage
        header={<header>Cabeçalho</header>}
        nav={<nav aria-label="Setores">Setores</nav>}
        cards={<p>Cards</p>}
        lista={<p>Lista</p>}
      />,
    );

    expect(screen.getByRole("heading", { level: 1, name: "Societário" })).toBeInTheDocument();
    expect(screen.getByText("Cards")).toBeInTheDocument();
    expect(screen.getByText("Lista")).toBeInTheDocument();
  });

  it("com erro, mostra a falha no lugar do conteúdo e o link para tentar de novo", () => {
    render(
      <SocietarioPage
        header={<header>Cabeçalho</header>}
        nav={null}
        cards={<p>Cards</p>}
        erro="Não foi possível carregar o resumo do Societário."
        tentarNovamenteHref="/societario"
      />,
    );

    expect(
      screen.getByText("Não foi possível carregar o resumo do Societário."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Cards")).toBeNull();
  });
});
