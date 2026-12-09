import { render, screen } from "@testing-library/react";

import { FaixasSemResponsavel } from "./faixas-sem-responsavel.component";

describe("FaixasSemResponsavel", () => {
  it("mostra uma faixa por Setor sem Responsável", () => {
    render(<FaixasSemResponsavel setores={["Contábil", "Fiscal"]} />);

    expect(screen.getAllByRole("status").map((faixa) => faixa.textContent)).toEqual([
      expect.stringContaining("Cliente sem Responsável no Setor Contábil"),
      expect.stringContaining("Cliente sem Responsável no Setor Fiscal"),
    ]);
  });

  it("não desenha nada quando nenhum Setor falta", () => {
    const { container } = render(<FaixasSemResponsavel setores={[]} />);

    expect(container).toBeEmptyDOMElement();
  });
});
