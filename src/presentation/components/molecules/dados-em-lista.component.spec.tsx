import { render, screen } from "@testing-library/react";

import { DadosEmLista } from "./dados-em-lista.component";

describe("DadosEmLista", () => {
  it("mostra cada rótulo com o seu valor, na ordem recebida", () => {
    const { container } = render(
      <DadosEmLista
        dados={[
          { rotulo: "E-mail", valor: "bia@rigonicontabil.local" },
          { rotulo: "Setor", valor: "RH" },
        ]}
      />,
    );

    expect(container.querySelectorAll("dt")).toHaveLength(2);
    expect(screen.getByText("E-mail").nextElementSibling).toHaveTextContent(
      "bia@rigonicontabil.local",
    );
    expect(screen.getByText("Setor").nextElementSibling).toHaveTextContent("RH");
  });
});
