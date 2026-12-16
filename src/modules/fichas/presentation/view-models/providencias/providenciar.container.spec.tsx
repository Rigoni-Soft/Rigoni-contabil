import { render, screen } from "@testing-library/react";

import { ProvidenciarContainer } from "./providenciar.container";
import { useProvidenciar } from "./use-providenciar.hook";

jest.mock("./use-providenciar.hook", () => ({ useProvidenciar: jest.fn() }));

describe("ProvidenciarContainer", () => {
  it("entrega a entrada ao hook e mostra o que falta para concluir", () => {
    jest.mocked(useProvidenciar).mockReturnValue({
      grupos: [],
      salvando: false,
      erro: undefined,
      sucesso: undefined,
      aoSalvar: jest.fn(),
      aoCancelar: jest.fn(),
    });
    const entrada = {
      alvo: { fichaId: "f1" },
      itens: [],
      setores: [],
      voltarHref: "/admin/formularios",
      permanece: true,
    };
    render(<ProvidenciarContainer {...entrada} faltamParaConcluir={["Receita Estadual"]} />);

    expect(useProvidenciar).toHaveBeenCalledWith(entrada);
    expect(screen.getByText("Faltam para concluir: Receita Estadual.")).toBeInTheDocument();
  });
});
