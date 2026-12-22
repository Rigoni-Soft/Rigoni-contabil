import { fireEvent, render, screen } from "@testing-library/react";

import { AcoesDaFichaContainer, EtapaDaFichaContainer } from "./acoes-da-ficha.container";
import { FichaContext, type FichaDoContexto } from "./ficha.context";

const confirmar = jest.fn();

jest.mock("./use-acoes-da-ficha.hook", () => ({
  useAcoesDaFicha: () => ({
    situacao: "Aguardando confirmação",
    confirmar: { rotulo: "Confirmar", ocupado: false, aoAcionar: confirmar },
  }),
}));

describe("EtapaDaFichaContainer", () => {
  it("mostra a etapa da Ficha do contexto", () => {
    render(
      <FichaContext value={{ estado: "rascunho" } as FichaDoContexto}>
        <EtapaDaFichaContainer />
      </FichaContext>,
    );

    expect(screen.getByText("Rascunho")).toBeInTheDocument();
  });
});

describe("AcoesDaFichaContainer", () => {
  it("o Concluir não fica na tela do formulário", () => {
    render(<AcoesDaFichaContainer />);

    expect(screen.queryByRole("button", { name: "Concluir" })).not.toBeInTheDocument();
  });

  it("monta a barra com o que o hook devolve", () => {
    render(<AcoesDaFichaContainer />);

    expect(screen.getByRole("region", { name: "Situação do formulário" })).toHaveTextContent(
      "Aguardando confirmação",
    );
  });

  it("o botão aciona o que o hook entregou", () => {
    render(<AcoesDaFichaContainer />);

    fireEvent.click(screen.getByRole("button", { name: "Confirmar" }));

    expect(confirmar).toHaveBeenCalledTimes(1);
  });
});
