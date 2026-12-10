import { render, screen } from "@testing-library/react";

import { HomePage } from "./home.page";

describe("HomePage", () => {
  it("mostra a busca e, sem acesso, não oferece Formulários", () => {
    render(<HomePage header={null} nav={null} busca={<p>busca de Cliente</p>} />);

    expect(screen.getByText("busca de Cliente")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Formulários" })).not.toBeInTheDocument();
  });

  it("com acesso aos Formulários, oferece o link para a tela deles", () => {
    render(<HomePage header={null} nav={null} busca={<p>busca de Cliente</p>} comFormularios />);

    expect(screen.getByRole("link", { name: "Formulários" })).toHaveAttribute("href", "/fichas");
    expect(screen.getByText("busca de Cliente")).toBeInTheDocument();
  });
});
