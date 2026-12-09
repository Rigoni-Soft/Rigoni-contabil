import { render, screen } from "@testing-library/react";

import { DadosEmLista } from "./dados-em-lista.component";

describe("DadosEmLista", () => {
  it("mostra cada rótulo com o seu valor, na ordem recebida", () => {
    render(
      <DadosEmLista
        dados={[
          { rotulo: "E-mail", valor: "bia@rigonicontabil.local" },
          { rotulo: "Setor", valor: "RH" },
        ]}
      />,
    );

    expect(screen.getAllByRole("term").map((rotulo) => rotulo.textContent)).toEqual([
      "E-mail",
      "Setor",
    ]);
    expect(screen.getByText("E-mail").nextElementSibling).toHaveTextContent(
      "bia@rigonicontabil.local",
    );
    expect(screen.getByText("Setor").nextElementSibling).toHaveTextContent("RH");
  });

  it("aceita número como valor, inclusive zero", () => {
    render(<DadosEmLista dados={[{ rotulo: "Clientes soltos", valor: 0 }]} />);

    expect(screen.getByText("Clientes soltos").nextElementSibling).toHaveTextContent("0");
  });
});
