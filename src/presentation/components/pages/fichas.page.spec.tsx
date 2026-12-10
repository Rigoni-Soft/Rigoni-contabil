import { render, screen } from "@testing-library/react";

import { FichasPage } from "./fichas.page";

describe("FichasPage", () => {
  it("põe o título Formulários, a ação à direita e o conteúdo", () => {
    render(
      <FichasPage
        header={<header>cabeçalho</header>}
        acao={<button>Nova</button>}
        conteudo={<p>lista</p>}
      />,
    );

    expect(screen.getByRole("heading", { level: 1, name: "Formulários" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Nova" })).toBeInTheDocument();
    expect(screen.getByText("lista")).toBeInTheDocument();
  });
});
