import { render, screen } from "@testing-library/react";

import { FilaEscolhida } from "./fila-escolhida.component";

describe("FilaEscolhida", () => {
  it("diz qual fila está aberta e volta a todos os formulários", () => {
    render(<FilaEscolhida titulo="Para completar" hrefDeTodas="/admin/formularios" />);

    expect(screen.getByRole("heading", { name: "Para completar" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver todos os formulários" })).toHaveAttribute(
      "href",
      "/admin/formularios",
    );
  });
});
