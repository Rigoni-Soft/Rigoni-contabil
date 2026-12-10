import { render, screen } from "@testing-library/react";

import { GrupoDeDocumentos } from "./grupo-de-documentos.component";

const LINHA = { chave: "cnh-0", rotulo: "CNH", anteriores: [], aoEscolher: jest.fn() };

describe("GrupoDeDocumentos", () => {
  it("mostra o título e uma linha por documento", () => {
    render(
      <GrupoDeDocumentos
        titulo="Documentos de Ana"
        linhas={[LINHA, { ...LINHA, chave: "rg-0", rotulo: "RG e CPF" }]}
        aceitar=".pdf"
        ocupado={false}
      />,
    );

    expect(screen.getByRole("heading", { name: "Documentos de Ana" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("sem linhas não desenha lista e mostra o conteúdo extra", () => {
    render(
      <GrupoDeDocumentos titulo="Outros" linhas={[]} aceitar=".pdf" ocupado={false}>
        <p>Campos extras</p>
      </GrupoDeDocumentos>,
    );

    expect(screen.queryByRole("list")).not.toBeInTheDocument();
    expect(screen.getByText("Campos extras")).toBeInTheDocument();
  });
});
