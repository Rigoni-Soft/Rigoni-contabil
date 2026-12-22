import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { DocumentosDoCliente } from "./documentos-do-cliente.component";

const grupos = [
  {
    titulo: "Documentos da empresa",
    linhas: [
      {
        chave: "alvara",
        rotulo: "Alvará",
        atual: { id: "b", versao: 2, nome: "alvara2.pdf", tamanho: "2 KB" },
        anteriores: [{ id: "a", versao: 1, nome: "alvara1.pdf", tamanho: "1 KB" }],
        aoEscolher: jest.fn(),
        aoAbrir: jest.fn(),
      },
      {
        chave: "contrato_social",
        rotulo: "Contrato social",
        anteriores: [],
        aoEscolher: jest.fn(),
        semAnexar: true,
      },
    ],
  },
];

describe("DocumentosDoCliente", () => {
  it("mostra a versão atual, o histórico sem apagar e o botão de nova versão", () => {
    render(<DocumentosDoCliente grupos={grupos} aceitar=".pdf" ocupado={false} />);

    expect(screen.getByText(/alvara2\.pdf · versão 2/)).toBeInTheDocument();
    expect(screen.getByText(/Versão 1: alvara1\.pdf/)).toBeInTheDocument();
    expect(screen.getByLabelText("Anexar nova versão de Alvará")).toBeInTheDocument();
  });

  it('quem só lê vê "Sem documento" e nenhum botão de anexar na linha', () => {
    render(<DocumentosDoCliente grupos={grupos} aceitar=".pdf" ocupado={false} />);

    expect(screen.getByText("Sem documento")).toBeInTheDocument();
    expect(screen.queryByLabelText(/Anexar .*Contrato social/)).not.toBeInTheDocument();
  });

  it("abre o documento da versão atual", async () => {
    render(<DocumentosDoCliente grupos={grupos} aceitar=".pdf" ocupado={false} />);

    await userEvent.click(screen.getByRole("button", { name: "Abrir Alvará" }));

    expect(grupos[0].linhas[0].aoAbrir).toHaveBeenCalled();
  });

  it("sem direito de anexar em Outros não mostra o campo, e com ele pede o nome antes", () => {
    const { rerender } = render(<DocumentosDoCliente grupos={[]} aceitar=".pdf" ocupado={false} />);
    expect(screen.queryByLabelText(/Nome do novo documento/)).not.toBeInTheDocument();
    expect(screen.getByText("Nenhum documento disponível.")).toBeInTheDocument();

    rerender(
      <DocumentosDoCliente
        grupos={[]}
        aceitar=".pdf"
        ocupado={false}
        avulso={{ rotulo: "", aoMudarRotulo: jest.fn(), aoEscolher: jest.fn() }}
      />,
    );

    expect(screen.getByRole("heading", { name: "Outro documento" })).toBeInTheDocument();
    expect(screen.getByLabelText(/Nome do novo documento/)).toBeInTheDocument();
    expect(screen.getByText("Preencha o nome para anexar em Outros.")).toBeInTheDocument();
  });

  it("mostra o erro da região", () => {
    render(<DocumentosDoCliente grupos={grupos} aceitar=".pdf" ocupado={false} erro="Falhou." />);

    expect(screen.getByRole("alert")).toHaveTextContent("Falhou.");
  });
});
