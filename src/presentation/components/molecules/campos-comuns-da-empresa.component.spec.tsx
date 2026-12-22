import { fireEvent, render, screen } from "@testing-library/react";

import { CamposComunsDaEmpresa } from "./campos-comuns-da-empresa.component";

describe("CamposComunsDaEmpresa", () => {
  const valores = { porte: "", nomeFantasia: "", telefone: "", email: "" };

  it.each([
    ["Porte", "porte", "ME"],
    ["Nome fantasia", "nomeFantasia", "Padaria Boa"],
    ["Telefone", "telefone", "4533334444"],
    ["E-mail", "email", "contato@padaria.test"],
  ])("%s avisa a mudança de %s", (rotulo, campo, valor) => {
    const aoMudar = jest.fn();
    render(<CamposComunsDaEmpresa valores={valores} portes={[["ME", "ME"]]} aoMudar={aoMudar} />);

    fireEvent.change(screen.getByLabelText(rotulo), { target: { value: valor } });

    expect(aoMudar).toHaveBeenCalledWith({ [campo]: valor });
  });
});
