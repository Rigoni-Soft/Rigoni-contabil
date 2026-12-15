import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { NovaTransferenciaContainer } from "./nova-transferencia.container";
import { useNovaTransferencia } from "./use-nova-transferencia.hook";

jest.mock("./use-nova-transferencia.hook", () => ({ useNovaTransferencia: jest.fn() }));

function hook(parcial: Partial<ReturnType<typeof useNovaTransferencia>> = {}) {
  const retorno = {
    cnpj: "11.222.333/0001-81",
    aoMudarCnpj: jest.fn(),
    aoAbrir: jest.fn(),
    abrindo: false,
    erro: undefined,
    atalho: undefined,
    ...parcial,
  };
  jest.mocked(useNovaTransferencia).mockReturnValue(retorno);
  return retorno;
}

describe("NovaTransferenciaContainer", () => {
  it("entrega ao organismo o que o hook calcula e abre ao enviar", async () => {
    const { aoAbrir } = hook();
    render(<NovaTransferenciaContainer />);

    expect(screen.getByLabelText(/CNPJ/)).toHaveValue("11.222.333/0001-81");
    await userEvent.click(screen.getByRole("button", { name: "Abrir formulário" }));

    expect(aoAbrir).toHaveBeenCalledTimes(1);
  });

  it("mostra a recusa e o atalho que o hook devolve", () => {
    hook({
      erro: "Este CNPJ é de um Cliente inativo.",
      atalho: { href: "/clientes/c-9", rotulo: "Abrir o Cliente" },
    });
    render(<NovaTransferenciaContainer />);

    expect(screen.getByText("Este CNPJ é de um Cliente inativo.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Abrir o Cliente" })).toHaveAttribute(
      "href",
      "/clientes/c-9",
    );
  });
});
