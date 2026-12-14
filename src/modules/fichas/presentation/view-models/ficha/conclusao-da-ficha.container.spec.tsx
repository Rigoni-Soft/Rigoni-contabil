import { render, screen } from "@testing-library/react";

import { ConclusaoDaFichaContainer } from "./conclusao-da-ficha.container";
import { useConclusaoDaFicha } from "./use-conclusao-da-ficha.hook";

jest.mock("./use-conclusao-da-ficha.hook", () => ({ useConclusaoDaFicha: jest.fn() }));

const comVisivel = (visivel: boolean) =>
  jest.mocked(useConclusaoDaFicha).mockReturnValue({
    visivel,
    cnpj: "",
    aoMudarCnpj: jest.fn(),
    podeConcluir: false,
    concluindo: false,
    aoConcluir: jest.fn(),
    aoSairDoCnpj: jest.fn(),
    erro: undefined,
    falha: undefined,
    hrefDoCliente: undefined,
    refDoResultado: { current: null },
  });

describe("ConclusaoDaFichaContainer", () => {
  it("monta o cartão para quem pode concluir", () => {
    comVisivel(true);
    render(<ConclusaoDaFichaContainer />);

    expect(screen.getByRole("button", { name: "Concluir" })).toBeInTheDocument();
  });

  it("não monta nada para os demais", () => {
    comVisivel(false);
    const { container } = render(<ConclusaoDaFichaContainer />);

    expect(container).toBeEmptyDOMElement();
  });
});
