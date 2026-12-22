import { render, screen } from "@testing-library/react";

import { AbasDaTela } from "./abas-da-tela.component";

const abas = [
  { valor: "cadastro", rotulo: "Cadastro operacional", href: "/clientes/1?aba=cadastro" },
  { valor: "rh", rotulo: "RH", href: "/clientes/1?aba=rh" },
];

describe("AbasDaTela", () => {
  it("marca só a aba ativa como a página atual", () => {
    render(<AbasDaTela rotulo="Seções do Cliente" abas={abas} ativa="rh" />);

    expect(screen.getByRole("link", { name: "RH" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Cadastro operacional" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("leva cada aba ao seu endereço", () => {
    render(<AbasDaTela rotulo="Seções do Cliente" abas={abas} ativa="cadastro" />);

    expect(screen.getByRole("navigation", { name: "Seções do Cliente" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "RH" })).toHaveAttribute("href", "/clientes/1?aba=rh");
  });
});
