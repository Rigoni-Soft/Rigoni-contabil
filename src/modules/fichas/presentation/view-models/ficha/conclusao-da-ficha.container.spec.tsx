import { render, screen } from "@testing-library/react";

import { ConclusaoDaFichaContainer } from "./conclusao-da-ficha.container";
import { useConclusaoDaFicha } from "./use-conclusao-da-ficha.hook";

jest.mock("./use-conclusao-da-ficha.hook", () => ({ useConclusaoDaFicha: jest.fn() }));

describe("ConclusaoDaFichaContainer", () => {
  it("entrega a Ficha ao hook e mostra o Concluir do tipo dela", () => {
    jest.mocked(useConclusaoDaFicha).mockReturnValue({
      cnpj: "",
      aoMudarCnpj: jest.fn(),
      podeConcluir: false,
      aoSairDoCnpj: jest.fn(),
      concluindo: false,
      aoConcluir: jest.fn(),
      erro: undefined,
      falha: undefined,
      hrefDoCliente: undefined,
      refDoResultado: { current: null },
      tipo: "alteracao",
    });
    render(<ConclusaoDaFichaContainer fichaId="f1" tipo="alteracao" />);

    expect(useConclusaoDaFicha).toHaveBeenCalledWith({ fichaId: "f1", tipo: "alteracao" });
    expect(screen.getByRole("heading", { name: "Concluir a alteração" })).toBeInTheDocument();
  });
});
