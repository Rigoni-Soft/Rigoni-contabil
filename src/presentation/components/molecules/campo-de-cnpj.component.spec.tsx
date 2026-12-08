import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { CampoDeCnpj } from "./campo-de-cnpj.component";

function Controlado() {
  const [valor, setValor] = useState("");
  return <CampoDeCnpj id="cnpj" value={valor} onChange={setValor} />;
}

describe("CampoDeCnpj", () => {
  it("mascara o que é digitado e limita ao tamanho do CNPJ", async () => {
    render(<Controlado />);
    const campo = screen.getByLabelText("CNPJ");

    await userEvent.type(campo, "11222333000181999");

    expect(campo).toHaveValue("11.222.333/0001-81");
    expect(campo).toHaveAttribute("placeholder", "00.000.000/0000-00");
  });

  it("corrigir um dígito no meio mantém o cursor onde se está editando", async () => {
    render(<Controlado />);
    const campo = screen.getByLabelText<HTMLInputElement>("CNPJ");
    await userEvent.type(campo, "11222333000181");

    await userEvent.type(campo, "{Backspace}", {
      initialSelectionStart: 4,
      initialSelectionEnd: 4,
    });
    expect(campo.selectionStart).toBe(2);
    await userEvent.keyboard("9");

    expect(campo).toHaveValue("11.922.333/0001-81");
    expect(campo.selectionStart).toBe(4);
  });

  it("Delete antes de um separador apaga o caractere seguinte", async () => {
    render(<Controlado />);
    const campo = screen.getByLabelText<HTMLInputElement>("CNPJ");
    await userEvent.type(campo, "11222333000181");

    await userEvent.type(campo, "{Delete}", {
      initialSelectionStart: 2,
      initialSelectionEnd: 2,
    });

    expect(campo).toHaveValue("11.223.330/0018-1");
    expect(campo.selectionStart).toBe(2);
  });

  it("colar um CNPJ mascarado com espaço na frente mantém o último dígito", async () => {
    render(<Controlado />);
    const campo = screen.getByLabelText("CNPJ");

    await userEvent.click(campo);
    await userEvent.paste(" 11.222.333/0001-81");

    expect(campo).toHaveValue("11.222.333/0001-81");
  });

  it("digitar no meio de um CNPJ completo não descarta o último dígito", async () => {
    render(<Controlado />);
    const campo = screen.getByLabelText<HTMLInputElement>("CNPJ");
    await userEvent.type(campo, "11222333000181");

    await userEvent.type(campo, "9", { initialSelectionStart: 4, initialSelectionEnd: 4 });

    expect(campo).toHaveValue("11.222.333/0001-81");
    expect(campo.selectionStart).toBe(4);
  });
});
