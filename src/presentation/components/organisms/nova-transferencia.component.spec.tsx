import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { NovaTransferencia } from "./nova-transferencia.component";

const montar = (props: Partial<React.ComponentProps<typeof NovaTransferencia>> = {}) => {
  const aoAbrir = jest.fn();
  const aoMudarCnpj = jest.fn();
  render(
    <NovaTransferencia
      cnpj="11.222.333/0001-81"
      aoMudarCnpj={aoMudarCnpj}
      aoAbrir={aoAbrir}
      abrindo={false}
      {...props}
    />,
  );
  return { aoAbrir, aoMudarCnpj };
};

describe("NovaTransferencia", () => {
  it("pede o CNPJ como único campo obrigatório e abre o formulário ao enviar", async () => {
    const { aoAbrir } = montar();

    expect(screen.getByLabelText(/CNPJ/)).toHaveAttribute("aria-required", "true");
    await userEvent.click(screen.getByRole("button", { name: "Abrir formulário" }));

    expect(aoAbrir).toHaveBeenCalledTimes(1);
  });

  it("Enter no campo também abre, e enquanto abre não abre de novo", async () => {
    const { aoAbrir } = montar({ abrindo: true });

    await userEvent.type(screen.getByLabelText(/CNPJ/), "{Enter}");

    expect(aoAbrir).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Abrindo…" })).toHaveAttribute("aria-busy", "true");
  });

  it("digitar devolve o CNPJ mascarado pelo campo", async () => {
    const { aoMudarCnpj } = montar({ cnpj: "" });

    await userEvent.type(screen.getByLabelText(/CNPJ/), "1");

    expect(aoMudarCnpj).toHaveBeenCalledWith("1");
  });

  it("CNPJ duplicado mostra a recusa e o caminho para o Cliente", () => {
    montar({
      erro: "Já existe um Cliente com este CNPJ.",
      atalho: { href: "/clientes/abc", rotulo: "Abrir o Cliente" },
    });

    expect(screen.getByText("Já existe um Cliente com este CNPJ.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Abrir o Cliente" })).toHaveAttribute(
      "href",
      "/clientes/abc",
    );
  });
});
