import { render, screen } from "@testing-library/react";

import { LinhaDeDiferenca } from "./linha-de-diferenca.component";

describe("LinhaDeDiferenca", () => {
  it("mostra o campo com o valor atual e o proposto", () => {
    render(
      <ul>
        <LinhaDeDiferenca rotulo="Cidade" atual="Cascavel" proposto="Foz" />
      </ul>,
    );

    expect(screen.getByText("Cidade")).toBeInTheDocument();
    expect(screen.getByText("Cascavel")).toBeInTheDocument();
    expect(screen.getByText("Foz")).toBeInTheDocument();
  });

  it("valor vazio aparece como não informado", () => {
    render(
      <ul>
        <LinhaDeDiferenca rotulo="Telefone" atual="" proposto="4599" />
      </ul>,
    );

    expect(screen.getByText(/Não informado/)).toBeInTheDocument();
  });
});
