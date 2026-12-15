import { fireEvent, render, screen, within } from "@testing-library/react";

import { AcoesDaFichaContainer, EtapaDaFichaContainer } from "./acoes-da-ficha.container";
import { FichaContext, type FichaDoContexto } from "./ficha.context";

const confirmar = jest.fn();

jest.mock("./use-acoes-da-ficha.hook", () => ({
  useAcoesDaFicha: () => ({
    situacao: "Aguardando confirmação",
    confirmar: { rotulo: "Confirmar", ocupado: false, aoAcionar: confirmar },
  }),
}));

const conclusao = { visivel: false };
const aoConcluir = jest.fn();

jest.mock("./use-conclusao-da-ficha.hook", () => ({
  useConclusaoDaFicha: () => ({
    visivel: conclusao.visivel,
    cnpj: "",
    aoMudarCnpj: jest.fn(),
    podeConcluir: true,
    concluindo: false,
    aoConcluir,
    refDoResultado: { current: null },
  }),
}));

afterEach(() => {
  conclusao.visivel = false;
});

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
  it("para quem pode concluir, o CNPJ e o Concluir ficam no quadro das ações", () => {
    conclusao.visivel = true;
    render(<AcoesDaFichaContainer />);

    const quadro = screen.getByRole("region", { name: "Situação do formulário" });
    fireEvent.click(within(quadro).getByRole("button", { name: "Concluir" }));

    expect(aoConcluir).toHaveBeenCalledTimes(1);
  });

  it("para os demais, não há o que concluir", () => {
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
