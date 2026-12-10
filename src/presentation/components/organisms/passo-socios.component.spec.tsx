import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { PassoSocios } from "./passo-socios.component";

const SOCIO = {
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
      { tipo: "pf", nome: "", identificacao: "", participacao: "", administrador: false },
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

  it("marcar administrador e remover", async () => {
    const aoMudar = jest.fn();
    render(<PassoSocios valores={{ socios: [SOCIO] }} aoMudar={aoMudar} />);

    await userEvent.click(screen.getByLabelText("Administrador"));
    await userEvent.click(screen.getByRole("button", { name: "Remover sócio 1" }));

    expect(aoMudar).toHaveBeenNthCalledWith(1, [{ ...SOCIO, administrador: true }]);
    expect(aoMudar).toHaveBeenNthCalledWith(2, []);
  });
});
