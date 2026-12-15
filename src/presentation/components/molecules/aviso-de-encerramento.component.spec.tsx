import { render, screen } from "@testing-library/react";

import { AvisoDeEncerramento } from "./aviso-de-encerramento.component";

describe("AvisoDeEncerramento", () => {
  it("mostra o título, que recebe o foco, o texto e o papel pedido", () => {
    render(<AvisoDeEncerramento titulo="Recebido" texto="Pode fechar." role="status" />);

    expect(screen.getByRole("status")).toHaveTextContent("Pode fechar.");
    expect(screen.getByRole("heading", { name: "Recebido" })).toHaveAttribute("tabindex", "-1");
  });
});
