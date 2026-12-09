import { render, screen } from "@testing-library/react";

import { TelaDaPessoaPage } from "./tela-da-pessoa.page";

describe("TelaDaPessoaPage", () => {
  it("mostra o nome da pessoa, o conteúdo e o caminho de volta para Funcionários e Líderes", () => {
    render(
      <TelaDaPessoaPage
        header={null}
        nav={null}
        titulo="Bia Souza"
        conteudo={<p>ações da pessoa</p>}
      />,
    );

    expect(screen.getByRole("heading", { name: "Bia Souza" })).toBeInTheDocument();
    expect(screen.getByText("ações da pessoa")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /voltar/i })).toHaveAttribute(
      "href",
      "/administrativo/funcionarios",
    );
  });
});
