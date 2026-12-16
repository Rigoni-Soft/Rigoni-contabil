import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import {
  FormularioDeProvidencias,
  type GrupoNoFormulario,
} from "./formulario-de-providencias.component";

const providencia = {
  prazo: null,
  valores: {
    estado: "a_fazer",
    data: "",
    valor: "",
    setorDoAcesso: "",
    responsavel: "",
    observacao: "",
  },
  opcoesDeEstado: [{ valor: "a_fazer", rotulo: "A fazer" }],
  aoMudar: jest.fn(),
};
const grupos: GrupoNoFormulario[] = [
  {
    titulo: "Travam a conclusão",
    providencias: [
      { ...providencia, chave: "codigo", nome: "Código no sistema", rotuloDoValor: "Código" },
      { ...providencia, chave: "bombeiros", nome: "Bombeiros" },
    ],
  },
];

describe("FormularioDeProvidencias", () => {
  it("cada providência mostra só os campos que a afetam", () => {
    render(
      <FormularioDeProvidencias
        grupos={grupos}
        salvando={false}
        aoSalvar={jest.fn()}
        aoCancelar={jest.fn()}
      />,
    );

    expect(screen.getAllByLabelText("Estado")).toHaveLength(2);
    expect(screen.getAllByLabelText("Código")).toHaveLength(1);
    expect(screen.queryByLabelText("Setor que tem o acesso")).not.toBeInTheDocument();
  });

  it("salva e cancela o formulário inteiro", async () => {
    const aoSalvar = jest.fn();
    const aoCancelar = jest.fn();
    render(
      <FormularioDeProvidencias
        grupos={grupos}
        salvando={false}
        aoSalvar={aoSalvar}
        aoCancelar={aoCancelar}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(aoSalvar).toHaveBeenCalledTimes(1);
    expect(aoCancelar).toHaveBeenCalledTimes(1);
  });
});
