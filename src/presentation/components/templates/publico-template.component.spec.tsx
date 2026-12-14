import { render, screen } from "@testing-library/react";

import { PublicoTemplate } from "./publico-template.component";

describe("PublicoTemplate", () => {
  it("tem a marca e o título, sem navegação nem links", () => {
    render(
      <PublicoTemplate marca="Rigoni Contabilidade" titulo="Ficha de abertura">
        <p>corpo</p>
      </PublicoTemplate>,
    );

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Ficha de abertura");
    expect(screen.getByRole("main")).toHaveTextContent("Rigoni Contabilidade");
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
