import { render, screen } from "@testing-library/react";

import { DadosDoClienteForm } from "./dados-do-cliente-form.component";

const campo = (name: string) => ({
  name,
  ref: jest.fn(),
  onChange: jest.fn(),
  onBlur: jest.fn(),
});

const renderizar = (props: Partial<React.ComponentProps<typeof DadosDoClienteForm>> = {}) =>
  render(
    <DadosDoClienteForm
      campos={{ empresa: campo("empresa"), cnpj: campo("cnpj"), email: campo("email") }}
      errors={{}}
      regime="MEI"
      onSubmit={jest.fn()}
      onCancelar={jest.fn()}
      pendente={false}
      {...props}
    />,
  );

describe("DadosDoClienteForm", () => {
  it("é um formulário com nome próprio, empresa e CNPJ obrigatórios e Regime em leitura", () => {
    renderizar();

    expect(screen.getByRole("form", { name: "Dados do Cliente" })).toBeInTheDocument();
    expect(screen.getByLabelText(/Nome da empresa/)).toHaveAttribute("aria-required", "true");
    expect(screen.getByLabelText(/CNPJ do Cliente/)).toHaveAttribute("aria-required", "true");
    expect(screen.getByLabelText("Regime do Cliente")).toHaveAttribute("readonly");
  });

  it("enquanto salva, os botões seguem focáveis e inativos", () => {
    renderizar({ pendente: true });

    expect(screen.getByRole("button", { name: "Salvando…" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(screen.getByRole("button", { name: "Cancelar" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });
});
