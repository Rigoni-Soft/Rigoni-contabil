import { render, screen } from "@testing-library/react";

import { DadosDoClienteDoSocietario } from "./dados-do-cliente-do-societario.component";

describe("DadosDoClienteDoSocietario", () => {
  it("mostra CNPJ, Regime e o documento contratual", () => {
    render(
      <DadosDoClienteDoSocietario
        cliente={{ cnpj: "11.222.333/0001-81", regime: "Simples Nacional" }}
        tentarNovamenteHref="/clientes/c1"
        documentoContratual={<p>documento</p>}
      />,
    );

    expect(screen.getByText("11.222.333/0001-81")).toBeInTheDocument();
    expect(screen.getByText("Simples Nacional")).toBeInTheDocument();
    expect(screen.getByText("documento")).toBeInTheDocument();
  });

  it("na falha de carga avisa e oferece tentar de novo", () => {
    render(
      <DadosDoClienteDoSocietario
        cliente={null}
        tentarNovamenteHref="/clientes/c1"
        documentoContratual={<p>documento</p>}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar o Cliente.");
    expect(screen.getByRole("link", { name: "Tentar novamente" })).toHaveAttribute(
      "href",
      "/clientes/c1",
    );
    expect(screen.queryByText("documento")).not.toBeInTheDocument();
  });
});
