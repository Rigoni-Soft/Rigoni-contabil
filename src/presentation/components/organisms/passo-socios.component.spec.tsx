import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { PassoSocios } from "./passo-socios.component";

const SOCIO = {
  id: "s1",
  tipo: "pf",
  nome: "Maria",
  identificacao: "",
  participacao: "100",
  administrador: false,
};

describe("PassoSocios", () => {
  it("adiciona um sócio pessoa física sem participação", async () => {
    const aoMudar = jest.fn();
    render(<PassoSocios valores={{ socios: [] }} aoMudar={aoMudar} />);

    await userEvent.click(screen.getByRole("button", { name: "Adicionar sócio" }));

    expect(aoMudar).toHaveBeenCalledWith([
      {
        id: expect.any(String),
        tipo: "pf",
        nome: "",
        identificacao: "",
        participacao: "",
        administrador: false,
      },
    ]);
  });

  it("pessoa jurídica pede CNPJ; pessoa física pede CPF", async () => {
    const aoMudar = jest.fn();
    const { rerender } = render(<PassoSocios valores={{ socios: [SOCIO] }} aoMudar={aoMudar} />);
    expect(screen.getByLabelText("CPF")).toBeInTheDocument();

    await userEvent.selectOptions(screen.getByLabelText("Tipo"), "pj");
    expect(aoMudar).toHaveBeenCalledWith([{ ...SOCIO, tipo: "pj" }]);

    rerender(<PassoSocios valores={{ socios: [{ ...SOCIO, tipo: "pj" }] }} aoMudar={aoMudar} />);
    expect(screen.getByLabelText("CNPJ")).toBeInTheDocument();
  });

  it("mostra os documentos de cada sócio abaixo da lista e entrega o arquivo escolhido", async () => {
    const aoEscolher = jest.fn();
    const arquivo = new File(["x"], "rg.pdf", { type: "application/pdf" });
    render(
      <PassoSocios
        valores={{ socios: [SOCIO] }}
        aoMudar={jest.fn()}
        documentos={{
          aceitar: ".pdf",
          ocupado: false,
          grupos: [
            {
              titulo: "Documentos de Maria",
              linhas: [{ chave: "rg_e_cpf-0", rotulo: "RG e CPF", anteriores: [], aoEscolher }],
            },
          ],
        }}
      />,
    );

    expect(screen.getByRole("heading", { name: "Documentos de Maria" })).toBeInTheDocument();
    expect(screen.getByText("Pendente")).toBeInTheDocument();
    await userEvent.upload(screen.getByLabelText("Anexar RG e CPF"), arquivo);
    expect(aoEscolher).toHaveBeenCalledWith(arquivo);
  });

  it("sem sócio, não há documentos de sócio; o erro de anexo aparece", () => {
    const { rerender } = render(
      <PassoSocios
        valores={{ socios: [] }}
        aoMudar={jest.fn()}
        documentos={{ aceitar: ".pdf", ocupado: false, grupos: [] }}
      />,
    );
    expect(screen.queryByText(/Documentos de/)).not.toBeInTheDocument();

    rerender(
      <PassoSocios
        valores={{ socios: [SOCIO] }}
        aoMudar={jest.fn()}
        documentos={{
          aceitar: ".pdf",
          ocupado: false,
          erro: "O arquivo está vazio.",
          grupos: [{ titulo: "Documentos de Maria", linhas: [] }],
        }}
      />,
    );
    expect(screen.getByText("O arquivo está vazio.")).toBeInTheDocument();
  });

  it("marcar administrador e remover", async () => {
    const aoMudar = jest.fn();
    render(<PassoSocios valores={{ socios: [SOCIO] }} aoMudar={aoMudar} />);

    await userEvent.click(screen.getByLabelText("Administrador"));
    await userEvent.click(screen.getByRole("button", { name: "Remover sócio 1" }));

    expect(aoMudar).toHaveBeenNthCalledWith(1, [{ ...SOCIO, administrador: true }]);
    expect(aoMudar).toHaveBeenNthCalledWith(2, []);
  });
});
