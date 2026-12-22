import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ConclusaoDaFicha, type ConclusaoDaFichaProps } from "./conclusao-da-ficha.component";

function montar(sobrescritas: Partial<ConclusaoDaFichaProps> = {}) {
  const props: ConclusaoDaFichaProps = {
    cnpj: "11.222.333/0001-81",
    aoMudarCnpj: jest.fn(),
    podeConcluir: true,
    concluindo: false,
    aoConcluir: jest.fn(),
    ...sobrescritas,
  };
  render(<ConclusaoDaFicha {...props} />);
  return props;
}

const concluir = () => userEvent.click(screen.getByRole("button", { name: "Concluir" }));

describe("ConclusaoDaFicha", () => {
  it("conclui com o CNPJ completo", async () => {
    const props = montar();

    await concluir();

    expect(props.aoConcluir).toHaveBeenCalled();
  });

  it("com o CNPJ incompleto, não conclui", async () => {
    const props = montar({ cnpj: "11.222", podeConcluir: false });

    await concluir();

    expect(props.aoConcluir).not.toHaveBeenCalled();
  });

  it("CNPJ duplicado mostra o erro com o atalho para onde ele está", () => {
    montar({
      erro: {
        texto: "Já existe um Cliente com este CNPJ.",
        atalho: { href: "/clientes/c1", rotulo: "Abrir o Cliente" },
      },
    });

    expect(screen.getByRole("alert")).toHaveTextContent("Já existe um Cliente com este CNPJ.");
    expect(screen.getByRole("link", { name: "Abrir o Cliente" })).toHaveAttribute(
      "href",
      "/clientes/c1",
    );
  });

  it("na transferência o CNPJ só se confere e o texto é o da transferência", async () => {
    const props = montar({ tipo: "transferencia" });

    expect(screen.getByRole("heading", { name: "Concluir a transferência" })).toBeInTheDocument();
    expect(screen.getByLabelText(/CNPJ/)).toHaveAttribute("readonly");
    expect(screen.getByLabelText(/CNPJ/)).toBeEnabled();
    await concluir();
    expect(props.aoConcluir).toHaveBeenCalled();
  });

  it("na transferência a recusa aparece solta, não como erro do campo desativado", () => {
    montar({ tipo: "transferencia", erro: { texto: "Faltam providências obrigatórias: Alvará." } });

    expect(screen.getByRole("alert")).toHaveTextContent("Faltam providências obrigatórias");
    expect(screen.getByLabelText(/CNPJ/)).not.toBeInvalid();
  });

  it("transferência concluída avisa que o Cliente foi criado", () => {
    montar({ hrefDoCliente: "/clientes/c1", tipo: "transferencia" });

    expect(screen.getByRole("status")).toHaveTextContent("Transferência concluída");
  });

  it("alteração concluída não fala em abertura nem em Cliente criado", () => {
    montar({ hrefDoCliente: "/clientes/c1", tipo: "alteracao" });

    expect(screen.getByRole("status")).toHaveTextContent(
      "Alteração concluída. O Cliente foi atualizado.",
    );
  });

  it("concluída, troca o formulário pelo atalho do Cliente", () => {
    montar({ hrefDoCliente: "/clientes/c1" });

    expect(screen.getByRole("status")).toHaveTextContent("Abertura concluída");
    expect(screen.queryByRole("button", { name: "Concluir" })).not.toBeInTheDocument();
  });
});
