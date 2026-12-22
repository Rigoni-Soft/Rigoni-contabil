import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { DocumentosDoClienteContainer } from "./documentos-do-cliente.container";
import { useDocumentosDoCliente } from "./use-documentos-do-cliente.hook";

jest.mock("./use-documentos-do-cliente.hook", () => ({ useDocumentosDoCliente: jest.fn() }));

describe("DocumentosDoClienteContainer", () => {
  it("entrega ao organismo o que o hook calcula e abre o documento ao clicar", async () => {
    const aoAbrir = jest.fn();
    jest.mocked(useDocumentosDoCliente).mockReturnValue({
      grupos: [
        {
          titulo: "Documentos da empresa",
          linhas: [
            {
              chave: "alvara",
              rotulo: "Alvará",
              atual: { id: "d1", nome: "alvara.pdf", versao: 1, tamanho: "1 KB", quando: "" },
              anteriores: [],
              aoEscolher: jest.fn(),
              aoAbrir,
            },
          ],
        },
      ],
      avulso: undefined,
      alteracao: undefined,
      aceitar: ".pdf",
      ocupado: false,
      erro: undefined,
    });

    render(
      <DocumentosDoClienteContainer
        clienteId="c1"
        documentos={[]}
        socios={[]}
        anexaveis={[]}
        proximoNumeroDeAlteracao={null}
        hoje="2026-12-16"
      />,
    );

    expect(useDocumentosDoCliente).toHaveBeenCalledWith(
      expect.objectContaining({ clienteId: "c1" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Abrir Alvará" }));
    expect(aoAbrir).toHaveBeenCalledTimes(1);
  });
});
