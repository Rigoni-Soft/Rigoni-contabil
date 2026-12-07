import { render, screen } from "@testing-library/react";

import { DocumentosDoCadastro } from "./documentos-do-cadastro.component";

describe("DocumentosDoCadastro", () => {
  it("põe o título Documentos sobre o conteúdo recebido", () => {
    render(<DocumentosDoCadastro>Contrato social</DocumentosDoCadastro>);

    expect(screen.getByRole("heading", { level: 2, name: "Documentos" })).toBeInTheDocument();
    expect(screen.getByText("Contrato social")).toBeInTheDocument();
  });
});
