import { render, screen } from "@testing-library/react";

import { ResumoDoSetorPage } from "./resumo-do-setor.page";

describe("ResumoDoSetorPage", () => {
  it("na falha, o título diz o que houve", () => {
    render(<ResumoDoSetorPage header={<header />} nav={<nav />} erro="Erro ao ler." />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Não foi possível carregar o resumo do setor",
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Erro ao ler.");
  });

  it("com os dados, o título vem do próprio resumo", () => {
    render(<ResumoDoSetorPage header={<header />} nav={<nav />} resumo={<p>Cards</p>} />);

    expect(screen.getByText("Cards")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 1 })).not.toBeInTheDocument();
  });
});
