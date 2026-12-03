import { render, screen } from "@testing-library/react";

import { UsuariosListaPage } from "./usuarios-lista.page";

describe("UsuariosListaPage", () => {
  it("explica no cabeçalho o limite do Admin", () => {
    render(<UsuariosListaPage header={null} lista={<p>lista</p>} />);

    expect(screen.getByRole("heading", { name: "Usuários" })).toBeInTheDocument();
    expect(screen.getByText(/O Admin só age no Setor Administrativo/)).toBeInTheDocument();
  });

  it("na falha de carga o título diz o que houve, sem a descrição", () => {
    render(<UsuariosListaPage header={null} lista={<p>erro</p>} falhou />);

    expect(
      screen.getByRole("heading", { name: "Não foi possível carregar os usuários" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/O Admin só age/)).not.toBeInTheDocument();
  });
});
