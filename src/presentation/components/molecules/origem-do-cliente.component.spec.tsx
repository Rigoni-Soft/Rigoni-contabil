import { render, screen } from "@testing-library/react";

import { OrigemDoCliente } from "./origem-do-cliente.component";

describe("OrigemDoCliente", () => {
  it("lista a origem, o escritório antigo e o início sob o título", () => {
    render(
      <OrigemDoCliente
        linhas={[
          { rotulo: "Origem", valor: "Transferência de outro escritório" },
          { rotulo: "Escritório antigo", valor: "Contábil Antiga" },
          { rotulo: "Início da responsabilidade", valor: "10/01/2027" },
        ]}
      />,
    );

    expect(screen.getByRole("heading", { name: "Origem do Cliente" })).toBeInTheDocument();
    expect(screen.getByText("Escritório antigo")).toBeInTheDocument();
    expect(screen.getByText("Contábil Antiga")).toBeInTheDocument();
    expect(screen.getByText("10/01/2027")).toBeInTheDocument();
  });
});
