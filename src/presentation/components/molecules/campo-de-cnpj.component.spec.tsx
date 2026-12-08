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
});
