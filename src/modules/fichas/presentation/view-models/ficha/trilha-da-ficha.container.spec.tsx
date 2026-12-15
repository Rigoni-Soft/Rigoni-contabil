import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { FichaContext, type FichaDoContexto } from "./ficha.context";
import { TrilhaDaFichaContainer } from "./trilha-da-ficha.container";

describe("TrilhaDaFichaContainer", () => {
  it("mostra a trilha do contexto e escolher um passo salva e troca pelo hook", async () => {
    const irPara = jest.fn();
    const valor = {
      trilha: [
        { id: "empresa", rotulo: "Empresa", atual: true, pendente: true },
        { id: "endereco", rotulo: "Endereço", atual: false, pendente: false },
      ],
      irPara,
    } as unknown as FichaDoContexto;

    render(
      <FichaContext value={valor}>
        <TrilhaDaFichaContainer />
      </FichaContext>,
    );
    await userEvent.click(screen.getByRole("button", { name: /Endereço/ }));

    expect(irPara).toHaveBeenCalledWith("endereco");
  });
});

describe("TrilhaDaFichaContainer sem os passos", () => {
  it("com o prospect não mostra a trilha", () => {
    const { container } = render(
      <FichaContext value={{ comOProspect: true } as FichaDoContexto}>
        <TrilhaDaFichaContainer />
      </FichaContext>,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("quem não corrige não vê os passos", () => {
    const { container } = render(
      <FichaContext value={{ comOAdm: true } as FichaDoContexto}>
        <TrilhaDaFichaContainer />
      </FichaContext>,
    );

    expect(container).toBeEmptyDOMElement();
  });
});
