import { render, screen } from "@testing-library/react";

import { NovaTransferenciaPage } from "./nova-transferencia.page";

describe("NovaTransferenciaPage", () => {
  it("põe o formulário sob o título, com o caminho de volta", () => {
    render(
      <NovaTransferenciaPage
        header={<header>Cabeçalho</header>}
        voltarHref="/admin/formularios"
        formulario={<p>Formulário do CNPJ</p>}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Formulário de transferência" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Voltar/ })).toHaveAttribute(
      "href",
      "/admin/formularios",
    );
    expect(screen.getByText("Formulário do CNPJ")).toBeInTheDocument();
  });
});
