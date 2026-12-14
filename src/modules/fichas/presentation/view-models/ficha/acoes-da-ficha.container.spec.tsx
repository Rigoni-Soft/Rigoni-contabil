import { render, screen } from "@testing-library/react";

import { AcoesDaFichaContainer } from "./acoes-da-ficha.container";

jest.mock("./use-acoes-da-ficha.hook", () => ({
  useAcoesDaFicha: () => ({ situacao: "Aguardando confirmação" }),
}));

describe("AcoesDaFichaContainer", () => {
  it("monta a barra com o que o hook devolve", () => {
    render(<AcoesDaFichaContainer />);

    expect(screen.getByRole("region", { name: "Situação da Ficha" })).toHaveTextContent(
      "Aguardando confirmação",
    );
  });
});
