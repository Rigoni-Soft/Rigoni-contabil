import { render, screen } from "@testing-library/react";
import { useForm } from "react-hook-form";

import { DadosDoClienteForm } from "./dados-do-cliente-form.component";

const campo = (name: string) => ({
  name,
  ref: jest.fn(),
  onChange: jest.fn(),
  onBlur: jest.fn(),
});

type Props = React.ComponentProps<typeof DadosDoClienteForm>;

function ComFormulario(props: Partial<Props>) {
  const { control } = useForm({ defaultValues: { empresa: "", cnpj: "", email: "" } });
  return (
    <DadosDoClienteForm
      campos={{ empresa: campo("empresa"), email: campo("email") }}
      control={control}
      errors={{}}
      regime="MEI"
      onSubmit={jest.fn()}
      onCancelar={jest.fn()}
      pendente={false}
      {...props}
    />
  );
}

const renderizar = (props: Partial<Props> = {}) => render(<ComFormulario {...props} />);

describe("DadosDoClienteForm", () => {
  it("somente leitura: os campos não se editam e não há Salvar nem Cancelar", () => {
    renderizar({ somenteLeitura: true });

    expect(screen.getByLabelText(/^Empresa/)).toHaveAttribute("readonly");
    expect(screen.getByLabelText(/^CNPJ/)).toHaveAttribute("readonly");
    expect(screen.getByLabelText(/^E-mail/)).toHaveAttribute("readonly");
    expect(screen.queryByRole("button", { name: "Salvar dados" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cancelar" })).not.toBeInTheDocument();
  });

  it("é um formulário com nome próprio, empresa e CNPJ obrigatórios e Regime em leitura", () => {
    renderizar();

    expect(screen.getByRole("form", { name: "Dados do Cliente" })).toBeInTheDocument();
    expect(screen.getByLabelText(/^Empresa/)).toHaveAttribute("aria-required", "true");
    expect(screen.getByLabelText(/^CNPJ/)).toHaveAttribute("aria-required", "true");
    expect(screen.getByLabelText("Regime")).toHaveAttribute("readonly");
    expect(screen.getByLabelText("Regime")).toBeDisabled();
  });

  it("CNPJ e e-mail sem preenchimento automático nem teclado só numérico", () => {
    renderizar();

    const cnpj = screen.getByLabelText(/^CNPJ/);
    expect(cnpj).toHaveAttribute("placeholder", "00.000.000/0000-00");
    expect(cnpj).not.toHaveAttribute("inputmode");
    expect(screen.getByLabelText(/^E-mail/)).toHaveAttribute("autocomplete", "off");
    expect(screen.getByLabelText(/^E-mail/)).toHaveAttribute("maxlength", "254");
  });

  it("enquanto salva, os campos não aceitam digitação", () => {
    renderizar({ pendente: true });

    for (const rotulo of [/^Empresa/, /^CNPJ/, /^E-mail/]) {
      expect(screen.getByLabelText(rotulo)).toHaveAttribute("readonly");
    }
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
