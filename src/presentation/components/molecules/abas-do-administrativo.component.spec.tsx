import { render, screen } from "@testing-library/react";

import { AbasDoAdministrativo } from "./abas-do-administrativo.component";

describe("AbasDoAdministrativo", () => {
  it.each([
    ["/administrativo/setores", "Setores", "Funcionários e Líderes"],
    ["/administrativo/funcionarios", "Funcionários e Líderes", "Setores"],
  ])("em %s marca só a aba aberta com aria-current", (rotaAtual, aberta, outra) => {
    render(<AbasDoAdministrativo rotaAtual={rotaAtual} />);

    expect(screen.getByRole("link", { name: aberta })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: outra })).not.toHaveAttribute("aria-current");
  });

  it("leva a cada aba pela rota própria", () => {
    render(<AbasDoAdministrativo rotaAtual="/administrativo/setores" />);

    expect(screen.getByRole("link", { name: "Funcionários e Líderes" })).toHaveAttribute(
      "href",
      "/administrativo/funcionarios",
    );
  });
});
