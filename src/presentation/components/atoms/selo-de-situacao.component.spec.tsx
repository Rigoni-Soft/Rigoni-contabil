import { render, screen } from "@testing-library/react";

import { SeloDeSituacao } from "./selo-de-situacao.component";

describe("SeloDeSituacao", () => {
  it("mostra a data de início do Cliente que ainda não começou", () => {
    render(<SeloDeSituacao situacao="a_iniciar" iniciaEm="2027-01-15" />);

    expect(screen.getByText("Inicia em 15/01")).toBeInTheDocument();
  });

  it("marca o Cliente encerrado como inativo", () => {
    render(<SeloDeSituacao situacao="encerrado" iniciaEm="2026-01-15" />);

    expect(screen.getByText("Inativo")).toBeInTheDocument();
  });

  it("não mostra nada para o Cliente ativo", () => {
    const { container } = render(<SeloDeSituacao situacao="ativo" iniciaEm={null} />);

    expect(container).toBeEmptyDOMElement();
  });
});
