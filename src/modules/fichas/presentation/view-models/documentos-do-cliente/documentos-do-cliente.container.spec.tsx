import { render, screen } from "@testing-library/react";

import { DocumentosDoClienteContainer } from "./documentos-do-cliente.container";
import { useDocumentosDoCliente } from "./use-documentos-do-cliente.hook";

jest.mock("./use-documentos-do-cliente.hook", () => ({ useDocumentosDoCliente: jest.fn() }));

describe("DocumentosDoClienteContainer", () => {
  it("entrega ao organismo o que o hook calcula", () => {
    jest.mocked(useDocumentosDoCliente).mockReturnValue({
      grupos: [
        {
          titulo: "Documentos da empresa",
          linhas: [{ chave: "alvara", rotulo: "Alvará", anteriores: [], aoEscolher: jest.fn() }],
        },
      ],
      avulso: undefined,
      aceitar: ".pdf",
      ocupado: false,
      erro: undefined,
    });

    render(
      <DocumentosDoClienteContainer clienteId="c1" documentos={[]} socios={[]} anexaveis={[]} />,
    );

    expect(useDocumentosDoCliente).toHaveBeenCalledWith(
      expect.objectContaining({ clienteId: "c1" }),
    );
    expect(screen.getByText("Alvará")).toBeInTheDocument();
  });
});
