import { render, screen } from "@testing-library/react";

import { AdministrativoPage } from "./administrativo.page";

describe("AdministrativoPage", () => {
  it("mostra o título, o Voltar ao resumo, a ação de criar e o conteúdo", () => {
    render(
      <AdministrativoPage
        header={null}
        nav={null}
        titulo="Setores"
        acao={{ href: "/administrativo/setores/novo", rotulo: "Criar setor" }}
        conteudo={<p>lista</p>}
      />,
    );

    expect(screen.getByRole("heading", { level: 1, name: "Setores" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /voltar/i })).toHaveAttribute(
      "href",
      "/administrativo",
    );
    expect(screen.getByRole("link", { name: "Criar setor" })).toHaveAttribute(
      "href",
      "/administrativo/setores/novo",
    );
    expect(screen.getByText("lista")).toBeInTheDocument();
  });

  it("sem ação, não oferece criar", () => {
    render(<AdministrativoPage header={null} nav={null} titulo="Funcionários" conteudo={null} />);

    expect(screen.queryByRole("link", { name: /criar/i })).not.toBeInTheDocument();
  });
});
