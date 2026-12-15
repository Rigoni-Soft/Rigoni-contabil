import { render, screen } from "@testing-library/react";

import { ResumoDoAdmPage } from "./resumo-do-adm.page";

describe("ResumoDoAdmPage", () => {
  it("leva às telas Setores e Funcionários e Líderes e mostra o título e a busca", () => {
    render(<ResumoDoAdmPage header={null} nav={null} busca={<p>busca de Cliente</p>} />);

    expect(screen.getByRole("link", { name: "Setores" })).toHaveAttribute(
      "href",
      "/administrativo/setores",
    );
    expect(screen.getByRole("link", { name: "Funcionários e Líderes" })).toHaveAttribute(
      "href",
      "/administrativo/funcionarios",
    );
    expect(screen.getByRole("heading", { level: 1, name: "Resumo do setor" })).toBeInTheDocument();
    expect(screen.getByText("busca de Cliente")).toBeInTheDocument();
  });

  it("com acesso aos Formulários, a seção deles vem abaixo da busca", () => {
    render(
      <ResumoDoAdmPage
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
