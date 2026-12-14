import { render, screen } from "@testing-library/react";

import { HomePage } from "./home.page";

describe("HomePage", () => {
  it("mostra a busca e, sem acesso, não oferece Formulários", () => {
    render(<HomePage header={null} nav={null} busca={<p>busca de Cliente</p>} />);

    expect(screen.getByText("busca de Cliente")).toBeInTheDocument();
    expect(screen.queryByText("seção de Formulários")).not.toBeInTheDocument();
  });

  it("com acesso aos Formulários, a seção deles vem abaixo da busca", () => {
    render(
      <HomePage
        header={null}
        nav={null}
        busca={<p>busca de Cliente</p>}
        formularios={<p>seção de Formulários</p>}
      />,
    );

    expect(
      screen
        .getByText("busca de Cliente")
        .compareDocumentPosition(screen.getByText("seção de Formulários")),
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });
});
