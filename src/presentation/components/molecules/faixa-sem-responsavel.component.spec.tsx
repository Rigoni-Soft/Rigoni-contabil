import { render, screen } from "@testing-library/react";

import { FaixaSemResponsavel } from "./faixa-sem-responsavel.component";

describe("FaixaSemResponsavel", () => {
  it.each([
    [undefined, "Cliente sem Responsável neste Setor"],
    ["Contábil", "Cliente sem Responsável no Setor Contábil"],
  ])("com o Setor %s diz: %s", (setor, texto) => {
    render(<FaixaSemResponsavel setor={setor} />);

    expect(screen.getByRole("status")).toHaveTextContent(texto);
  });
});
