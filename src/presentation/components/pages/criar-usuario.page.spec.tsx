import { render, screen } from "@testing-library/react";

import { CriarUsuarioPage } from "./criar-usuario.page";

const formulario = <button type="button">Cadastrar</button>;

describe("CriarUsuarioPage", () => {
  it("mostra o formulário sob o título do cadastro", () => {
    render(<CriarUsuarioPage header={null} formulario={formulario} />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Cadastrar Líder ou Funcionário" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cadastrar" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Tentar novamente" })).not.toBeInTheDocument();
  });

  it("na falha de carga dos Setores avisa e oferece tentar de novo, sem o formulário", () => {
    render(<CriarUsuarioPage header={null} formulario={formulario} falhou />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Não foi possível carregar os Setores" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Houve um erro ao ler os dados. Tente novamente.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Tentar novamente" })).toHaveAttribute(
      "href",
      "/admin/usuarios/novo",
    );
    expect(screen.queryByRole("button", { name: "Cadastrar" })).not.toBeInTheDocument();
  });
});
