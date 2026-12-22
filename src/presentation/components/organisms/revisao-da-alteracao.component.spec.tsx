import { render, screen } from "@testing-library/react";

import { RevisaoDaAlteracao } from "./revisao-da-alteracao.component";

const CAMPOS = [
  { chave: "endereco.cidade", rotulo: "Cidade", atual: "Cascavel", proposto: "Foz" },
  { chave: "empresa.email", rotulo: "E-mail", atual: "", proposto: "novo@a.test" },
];

describe("RevisaoDaAlteracao", () => {
  it("lista só os campos alterados, atual e proposto lado a lado", () => {
    render(<RevisaoDaAlteracao campos={CAMPOS} conflito={false} hrefDoCliente="/clientes/c1" />);

    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByText("Cascavel")).toBeInTheDocument();
    expect(screen.getByText("Foz")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("sem diferença diz que nada foi alterado", () => {
    render(<RevisaoDaAlteracao campos={[]} conflito={false} hrefDoCliente="/clientes/c1" />);

    expect(screen.getByText("Nada foi alterado ainda.")).toBeInTheDocument();
  });

  it("avisa o conflito e leva ao Cliente para abrir outro formulário", () => {
    render(<RevisaoDaAlteracao campos={CAMPOS} conflito hrefDoCliente="/clientes/c1" />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "O Cliente mudou desde que este formulário foi aberto",
    );
    expect(screen.getByRole("link", { name: "Abrir o Cliente" })).toHaveAttribute(
      "href",
      "/clientes/c1",
    );
  });
});
