import { render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useForm } from "react-hook-form";

import { DadosDoClienteContainer } from "./dados-do-cliente.container";
import { useDadosDoCliente } from "./use-dados-do-cliente.hook";

jest.mock("./use-dados-do-cliente.hook", () => ({ useDadosDoCliente: jest.fn() }));

const campo = <T extends string>(name: T) => ({
  name,
  onChange: jest.fn(),
  onBlur: jest.fn(),
  ref: jest.fn(),
});

describe("DadosDoClienteContainer", () => {
  it("entrega o hook à View e a ação do usuário chama o hook", async () => {
    const onCancelar = jest.fn();
    const formulario = renderHook(() =>
      useForm({ defaultValues: { empresa: "", cnpj: "", email: "" } }),
    );
    jest.mocked(useDadosDoCliente).mockReturnValue({
      campos: { empresa: campo("empresa"), email: campo("email") },
      control: formulario.result.current.control,
      errors: {},
      regime: "Lucro Real",
      onSubmit: jest.fn(),
      onCancelar,
      pendente: false,
      oculto: false,
      erroServidor: "Falha vinda do hook",
      sucesso: false,
    });
    const dados = { id: "c1", empresa: "X", cnpj: "1", regime: "lucro_real", email: null };
    render(<DadosDoClienteContainer dados={dados} />);

    expect(useDadosDoCliente).toHaveBeenCalledWith(dados, undefined);
    expect(screen.getByText("Falha vinda do hook")).toBeInTheDocument();
    expect(screen.getByLabelText("Regime")).toHaveValue("Lucro Real");

    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(onCancelar).toHaveBeenCalled();
  });
});
