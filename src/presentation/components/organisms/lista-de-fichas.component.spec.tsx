import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ListaDeFichas } from "./lista-de-fichas.component";

const base = {
  tipos: [["abertura", "Abertura"]] as Array<[string, string]>,
  estados: [["rascunho", "Rascunho"]] as Array<[string, string]>,
  tipo: "",
  estado: "",
  aoMudarTipo: jest.fn(),
  aoMudarEstado: jest.fn(),
  termo: "",
  aoMudarTermo: jest.fn(),
  buscando: false,
};

const FICHA = {
  id: "1",
  href: "/fichas/1",
  nome: "Padaria Ltda",
  tipo: "Abertura",
  estado: "Rascunho",
  atualizadaEm: "10/12/2026 10:00",
};

describe("ListaDeFichas", () => {
  it("lista as Fichas e conta", () => {
    render(<ListaDeFichas {...base} fichas={[FICHA]} />);

    expect(screen.getByRole("link", { name: /Padaria Ltda/ })).toHaveAttribute("href", "/fichas/1");
    expect(screen.getByRole("status")).toHaveTextContent("1 formulário");
  });

  it("sem Fichas, diz que nenhuma foi encontrada", () => {
    render(<ListaDeFichas {...base} fichas={[]} />);

    expect(screen.getByRole("status")).toHaveTextContent("Nenhum formulário encontrado.");
  });

  it("os filtros por tipo e estado avisam o ViewModel", async () => {
    const aoMudarTipo = jest.fn();
    const aoMudarEstado = jest.fn();
    render(
      <ListaDeFichas
        {...base}
        fichas={[]}
        aoMudarTipo={aoMudarTipo}
        aoMudarEstado={aoMudarEstado}
      />,
    );

    await userEvent.selectOptions(screen.getByLabelText("Tipo"), "abertura");
    await userEvent.selectOptions(screen.getByLabelText("Estado"), "rascunho");

    expect(aoMudarTipo).toHaveBeenCalledWith("abertura");
    expect(aoMudarEstado).toHaveBeenCalledWith("rascunho");
  });

  it("a busca por termo avisa o ViewModel", async () => {
    const aoMudarTermo = jest.fn();
    render(<ListaDeFichas {...base} fichas={[]} aoMudarTermo={aoMudarTermo} />);

    await userEvent.type(screen.getByLabelText("Buscar formulário"), "p");

    expect(aoMudarTermo).toHaveBeenCalledWith("p");
  });

  it("mostra o erro no lugar da contagem", () => {
    render(
      <ListaDeFichas {...base} fichas={[]} erro="Não foi possível carregar os formulários." />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Não foi possível carregar os formulários.",
    );
  });
});
