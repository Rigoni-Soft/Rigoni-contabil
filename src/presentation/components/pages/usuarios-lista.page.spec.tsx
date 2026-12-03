import { render, screen } from "@testing-library/react";

import { UsuariosListaPage } from "./usuarios-lista.page";

describe("UsuariosListaPage", () => {
  it("explica no cabeçalho o limite do Admin", () => {
    render(<UsuariosListaPage header={null} lista={<p>lista</p>} />);

    expect(screen.getByRole("heading", { name: "Usuários" })).toBeInTheDocument();
    expect(screen.getByText(/O Admin só age no Setor Administrativo/)).toBeInTheDocument();
  });

  it("na falha de carga avisa e oferece tentar de novo, sem a lista nem a descrição", () => {
    render(<UsuariosListaPage header={null} lista={<p>lista</p>} falhou />);

    expect(
      screen.getByRole("heading", { name: "Não foi possível carregar os usuários" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Houve um erro ao ler os dados. Tente novamente.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Tentar novamente" })).toHaveAttribute(
      "href",
      "/admin/usuarios",
    );
    expect(screen.queryByText("lista")).not.toBeInTheDocument();
    expect(screen.queryByText(/O Admin só age/)).not.toBeInTheDocument();
  });
});
