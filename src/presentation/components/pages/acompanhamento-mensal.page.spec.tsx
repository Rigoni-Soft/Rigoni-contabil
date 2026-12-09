import { render, screen } from "@testing-library/react";

import { AcompanhamentoMensalPage } from "./acompanhamento-mensal.page";

const abrir = (erro?: string) =>
  render(
    <AcompanhamentoMensalPage
      header={<header />}
      titulo="Folha de ponto"
      tituloDaFalha="Não foi possível carregar a folha de ponto"
      voltarHref="/rh"
      erro={erro}
      conteudo={<p>Empresa A</p>}
    />,
  );

describe("AcompanhamentoMensalPage", () => {
  it("com os dados, o título é o nome da tela", () => {
    abrir();

    expect(screen.getByRole("heading", { level: 1, name: "Folha de ponto" })).toBeInTheDocument();
    expect(screen.getByText("Empresa A")).toBeInTheDocument();
  });

  it("na falha, o título diz o que houve", () => {
    abrir("Erro ao ler.");

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Não foi possível carregar a folha de ponto",
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Erro ao ler.");
  });
});
