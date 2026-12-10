import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { LinhaDeDocumento, type LinhaDoDocumento } from "./linha-de-documento.component";

const LINHA: LinhaDoDocumento = {
  chave: "cnh-0",
  rotulo: "CNH",
  anteriores: [],
  aoEscolher: jest.fn(),
};

describe("LinhaDeDocumento", () => {
  it("sem arquivo, está pendente e oferece Anexar", () => {
    render(<LinhaDeDocumento linha={LINHA} aceitar=".pdf" ocupado={false} />);

    expect(screen.getByText("Pendente")).toBeInTheDocument();
    expect(screen.getByLabelText("Anexar CNH")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Remover/ })).not.toBeInTheDocument();
  });

  it("com rótulo acessível, Anexar e Remover nomeiam de quem é o documento", () => {
    render(
      <LinhaDeDocumento
        linha={{
          ...LINHA,
          rotuloAcessivel: "CNH de Ana",
          atual: { id: "d1", versao: 1, nome: "cnh.pdf", quando: "10/12/2026", tamanho: "1 KB" },
          aoRemover: jest.fn(),
        }}
        aceitar=".pdf"
        ocupado={false}
      />,
    );

    expect(screen.getByLabelText("Anexar nova versão de CNH de Ana")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remover CNH de Ana" })).toBeInTheDocument();
  });

  it("escolher o arquivo entrega o File", async () => {
    const aoEscolher = jest.fn();
    render(<LinhaDeDocumento linha={{ ...LINHA, aoEscolher }} aceitar=".pdf" ocupado={false} />);
    const arquivo = new File(["x"], "cnh.pdf", { type: "application/pdf" });

    await userEvent.setup().upload(screen.getByLabelText("Anexar CNH"), arquivo);

    expect(aoEscolher).toHaveBeenCalledWith(arquivo);
  });

  it("ocupado desabilita remover", () => {
    render(
      <LinhaDeDocumento
        linha={{
          ...LINHA,
          atual: { id: "d1", versao: 1, nome: "cnh.pdf", quando: "10/12/2026", tamanho: "1 KB" },
          aoRemover: jest.fn(),
        }}
        aceitar=".pdf"
        ocupado
      />,
    );

    expect(screen.getByRole("button", { name: "Remover CNH" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });
});
