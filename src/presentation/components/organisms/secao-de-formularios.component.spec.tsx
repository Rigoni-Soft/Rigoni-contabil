import { render, screen } from "@testing-library/react";

import { SecaoDeFormularios } from "./secao-de-formularios.component";

const FILA = { id: "confirmar", titulo: "Aguardando confirmação", quantidade: 2, href: "/x" };

describe("SecaoDeFormularios", () => {
  it("mostra o card da fila e leva à tela dos formulários", () => {
    render(<SecaoDeFormularios filas={[FILA]} href="/admin/formularios" tentarNovamenteHref="/" />);

    expect(screen.getByRole("link", { name: "Aguardando confirmação 2" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Abrir formulários" })).toHaveAttribute(
      "href",
      "/admin/formularios",
    );
  });

  it("sem conseguir ler as filas, avisa e mantém o caminho para a tela", () => {
    render(<SecaoDeFormularios filas={null} href="/admin/formularios" tentarNovamenteHref="/" />);

    expect(screen.getByText("Não foi possível carregar os formulários.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Abrir formulários" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Tentar novamente" })).toHaveAttribute("href", "/");
  });
});
