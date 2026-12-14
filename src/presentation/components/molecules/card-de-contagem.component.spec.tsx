import { render, screen } from "@testing-library/react";

import { CardDeContagem } from "./card-de-contagem.component";

describe("CardDeContagem", () => {
  it("é um link nomeado pelo título e pela quantidade", () => {
    render(<CardDeContagem href="/fichas?fila=completar" titulo="Para completar" quantidade={3} />);

    const card = screen.getByRole("link", { name: "Para completar 3" });
    expect(card).toHaveAttribute("href", "/fichas?fila=completar");
    expect(card).not.toHaveAttribute("aria-current");
  });

  it("marca a fila aberta", () => {
    render(<CardDeContagem href="/x" titulo="Para completar" quantidade={0} atual />);

    expect(screen.getByRole("link")).toHaveAttribute("aria-current", "page");
  });
});
