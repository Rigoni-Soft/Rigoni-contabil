import { render, screen } from "@testing-library/react";

import { FaixaSemResponsavel, FaixasSemResponsavel } from "./faixa-sem-responsavel.component";

describe("FaixaSemResponsavel", () => {
  it.each([
    [undefined, "Cliente sem Responsável neste Setor"],
    ["Contábil", "Cliente sem Responsável no Setor Contábil"],
  ])("com o Setor %s diz: %s", (setor, texto) => {
    render(<FaixaSemResponsavel setor={setor} />);

    expect(screen.getByRole("status")).toHaveTextContent(texto);
  });
});

describe("FaixasSemResponsavel", () => {
  it("mostra uma faixa por Setor em que falta, e nada quando não falta", () => {
    const { container, rerender } = render(<FaixasSemResponsavel setores={["Contábil", "RH"]} />);
    expect(screen.getAllByRole("status")).toHaveLength(2);

    rerender(<FaixasSemResponsavel setores={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
