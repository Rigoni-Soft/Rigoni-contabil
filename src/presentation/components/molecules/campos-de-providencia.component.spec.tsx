import { fireEvent, render, screen } from "@testing-library/react";

import { CamposDeProvidencia } from "./campos-de-providencia.component";

const aoMudar = jest.fn();
const base = {
  chave: "receita",
  nome: "Receita Estadual",
  prazo: null,
  valores: {
    estado: "a_fazer",
    data: "",
    valor: "",
    setorDoAcesso: "",
    responsavel: "",
    observacao: "",
  },
  opcoesDeEstado: [
    { valor: "a_fazer", rotulo: "A fazer" },
    { valor: "feito", rotulo: "Feito" },
  ],
  aoMudar,
};

describe("CamposDeProvidencia", () => {
  it("avisa a mudança só do campo alterado", () => {
    render(<CamposDeProvidencia {...base} />);

    fireEvent.change(screen.getByLabelText("Estado"), { target: { value: "feito" } });

    expect(aoMudar).toHaveBeenCalledWith({ estado: "feito" });
  });

  it("sem valor nem acesso a portal, não mostra esses campos", () => {
    render(<CamposDeProvidencia {...base} />);

    expect(screen.queryByLabelText("Protocolo")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Setor que tem o acesso")).not.toBeInTheDocument();
  });

  it("mostra o valor e o Setor quando a providência os guarda", () => {
    render(
      <CamposDeProvidencia
        {...base}
        rotuloDoValor="Protocolo"
        opcoesDeSetor={[{ valor: "societario", rotulo: "Societário" }]}
      />,
    );

    expect(screen.getByLabelText("Protocolo")).toBeInTheDocument();
    expect(screen.getByLabelText("Setor que tem o acesso")).toBeInTheDocument();
  });
});
