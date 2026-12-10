import { render, screen } from "@testing-library/react";

import { HistoricoDeVersoes } from "./historico-de-versoes.component";

describe("HistoricoDeVersoes", () => {
  it("lista as versões anteriores com nome, tamanho e data", () => {
    render(
      <HistoricoDeVersoes
        versoes={[
          { id: "d1", versao: 1, nome: "a.pdf", quando: "09/12/2026 09:00", tamanho: "900 KB" },
        ]}
      />,
    );

    expect(screen.getByText("Versões anteriores")).toBeInTheDocument();
    expect(screen.getByText("Versão 1: a.pdf · 900 KB · 09/12/2026 09:00")).toBeInTheDocument();
  });

  it("sem versões anteriores, não mostra nada", () => {
    const { container } = render(<HistoricoDeVersoes versoes={[]} />);

    expect(container).toBeEmptyDOMElement();
  });
});
