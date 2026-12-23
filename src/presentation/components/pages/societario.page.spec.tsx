import { render, screen } from "@testing-library/react";

import { SocietarioPage } from "./societario.page";

describe("SocietarioPage", () => {
  it("mostra o título, a busca, os cards, os formulários e o atalho das providências", () => {
    render(
      <SocietarioPage
        header={<header>Cabeçalho</header>}
        nav={<nav aria-label="Setores">Setores</nav>}
        busca={<p>Busca</p>}
        formularios={<p>Formulários</p>}
        cards={<p>Cards</p>}
        providenciasHref="/societario/providencias"
      />,
    );

    expect(screen.getByRole("heading", { level: 1, name: "Societário" })).toBeInTheDocument();
    expect(screen.getByText("Busca")).toBeInTheDocument();
    expect(screen.getByText("Formulários")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Resumo" })).toHaveTextContent("Cards");
    expect(screen.getByRole("link", { name: "Ver providências em aberto" })).toHaveAttribute(
      "href",
      "/societario/providencias",
    );
  });

  it("com erro no resumo, mostra a falha e mantém a busca e os formulários", () => {
    render(
      <SocietarioPage
        header={<header>Cabeçalho</header>}
        nav={null}
        busca={<p>Busca</p>}
        formularios={<p>Formulários</p>}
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
    expect(screen.getByText("Busca")).toBeInTheDocument();
    expect(screen.getByText("Formulários")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Tentar novamente" })).toHaveAttribute(
      "href",
      "/societario",
    );
  });
});
