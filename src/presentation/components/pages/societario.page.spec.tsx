import { render, screen } from "@testing-library/react";

import { SocietarioPage } from "./societario.page";

describe("SocietarioPage", () => {
  it("mostra o título, os cards e o atalho para as providências", () => {
    render(
      <SocietarioPage
        header={<header>Cabeçalho</header>}
        nav={<nav aria-label="Setores">Setores</nav>}
        cards={<p>Cards</p>}
        providenciasHref="/societario/providencias"
      />,
    );

    expect(screen.getByRole("heading", { level: 1, name: "Societário" })).toBeInTheDocument();
    expect(screen.getByText("Cards")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver providências em aberto" })).toHaveAttribute(
      "href",
      "/societario/providencias",
    );
  });

  it("com erro, mostra a falha no lugar do conteúdo e o link para tentar de novo", () => {
    render(
      <SocietarioPage
        header={<header>Cabeçalho</header>}
        nav={null}
        cards={<p>Cards</p>}
        providenciasHref="/societario/providencias"
        erro="Não foi possível carregar o resumo do Societário."
        tentarNovamenteHref="/societario"
      />,
    );

    expect(
      screen.getByText("Não foi possível carregar o resumo do Societário."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Cards")).toBeNull();
    expect(screen.getByRole("link", { name: "Tentar novamente" })).toHaveAttribute(
      "href",
      "/societario",
    );
  });
});
