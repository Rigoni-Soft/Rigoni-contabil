import { render, screen } from "@testing-library/react";

import { ProvidenciasEmAbertoPage } from "./providencias-em-aberto.page";

describe("ProvidenciasEmAbertoPage", () => {
  it("mostra o título, o voltar ao dashboard e a lista", () => {
    render(
      <ProvidenciasEmAbertoPage
        header={<header>Cabeçalho</header>}
        nav={null}
        titulo="Providências vencidas"
        voltarHref="/societario"
        lista={<p>Lista</p>}
      />,
    );

    expect(screen.getByRole("heading", { name: "Providências vencidas" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Societário/ })).toHaveAttribute("href", "/societario");
    expect(screen.getByText("Lista")).toBeInTheDocument();
  });

  it("com erro, mostra a falha no lugar da lista", () => {
    render(
      <ProvidenciasEmAbertoPage
        header={<header>Cabeçalho</header>}
        nav={null}
        titulo="Providências em aberto"
        voltarHref="/societario"
        lista={<p>Lista</p>}
        erro="Não foi possível carregar as providências em aberto."
        tentarNovamenteHref="/societario/providencias"
      />,
    );

    expect(
      screen.getByText("Não foi possível carregar as providências em aberto."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Lista")).toBeNull();
  });
});
