import { render, screen } from "@testing-library/react";

import { LinhaDoTempoDaFicha } from "./linha-do-tempo-da-ficha.component";

describe("LinhaDoTempoDaFicha", () => {
  it("lista cada evento com quem e quando", () => {
    render(
      <LinhaDoTempoDaFicha
        eventos={[
          { id: "1", rotulo: "Formulário criado", autor: "Ana", quando: "10/12/2026 10:00" },
          { id: "2", rotulo: "Formulário enviado", autor: "Ana", quando: "10/12/2026 10:05" },
        ]}
      />,
    );

    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByText("Ana · 10/12/2026 10:05")).toBeInTheDocument();
  });

  it("sem eventos, diz que não há nada", () => {
    render(<LinhaDoTempoDaFicha eventos={[]} />);

    expect(screen.getByText("Nada registrado ainda.")).toBeInTheDocument();
  });
});
