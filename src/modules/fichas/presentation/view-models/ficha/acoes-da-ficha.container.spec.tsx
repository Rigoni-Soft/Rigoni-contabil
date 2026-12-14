import { fireEvent, render, screen } from "@testing-library/react";

import { AcoesDaFichaContainer } from "./acoes-da-ficha.container";

const confirmar = jest.fn();

jest.mock("./use-acoes-da-ficha.hook", () => ({
  useAcoesDaFicha: () => ({
    situacao: "Aguardando confirmação",
    confirmar: { rotulo: "Confirmar", ocupado: false, aoAcionar: confirmar },
  }),
}));

describe("AcoesDaFichaContainer", () => {
  it("monta a barra com o que o hook devolve", () => {
    render(<AcoesDaFichaContainer />);

    expect(screen.getByRole("region", { name: "Situação da Ficha" })).toHaveTextContent(
      "Aguardando confirmação",
    );
  });

  it("o botão aciona o que o hook entregou", () => {
    render(<AcoesDaFichaContainer />);

    fireEvent.click(screen.getByRole("button", { name: "Confirmar" }));

    expect(confirmar).toHaveBeenCalledTimes(1);
  });
});
