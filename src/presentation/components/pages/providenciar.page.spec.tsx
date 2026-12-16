import { render, screen } from "@testing-library/react";

import { ProvidenciarPage } from "./providenciar.page";

const base = {
  header: <header>Topo</header>,
  voltarHref: "/admin/formularios",
  conteudo: <p>Planilha</p>,
};

describe("ProvidenciarPage", () => {
  it("mostra o título e o conteúdo", () => {
    render(<ProvidenciarPage {...base} />);

    expect(screen.getByRole("heading", { name: "Providenciar" })).toBeInTheDocument();
    expect(screen.getByText("Planilha")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Ver formulário" })).not.toBeInTheDocument();
  });

  it("com o formulário, oferece o link para consultá-lo", () => {
    render(<ProvidenciarPage {...base} hrefDaFicha="/admin/formularios/f1" />);

    expect(screen.getByRole("link", { name: "Ver formulário" })).toHaveAttribute(
      "href",
      "/admin/formularios/f1",
    );
  });
});
