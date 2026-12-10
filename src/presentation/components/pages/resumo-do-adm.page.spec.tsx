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
    expect(screen.queryByRole("link", { name: "Formulários" })).not.toBeInTheDocument();
  });

  it("com acesso aos Formulários, leva à tela deles ao lado dos outros links", () => {
    render(<ResumoDoAdmPage header={null} nav={null} busca={null} comFormularios />);

    expect(screen.getByRole("link", { name: "Formulários" })).toHaveAttribute("href", "/fichas");
  });
});
