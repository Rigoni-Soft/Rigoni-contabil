import { render, screen } from "@testing-library/react";

import { UsuariosListaPage } from "./usuarios-lista.page";

describe("UsuariosListaPage", () => {
  it("diz onde ficam as ações sobre pessoas", () => {
    render(<UsuariosListaPage header={null} lista={<p>lista</p>} />);

    expect(screen.getByRole("heading", { name: "Usuários" })).toBeInTheDocument();
    expect(screen.getByText(/Funcionários e Líderes/)).toBeInTheDocument();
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
