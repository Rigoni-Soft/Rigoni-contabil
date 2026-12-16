import { render, screen } from "@testing-library/react";

import { ProvidenciarContainer } from "./providenciar.container";
import { useProvidenciar } from "./use-providenciar.hook";

jest.mock("./use-providenciar.hook", () => ({ useProvidenciar: jest.fn() }));

describe("ProvidenciarContainer", () => {
  it("entrega a entrada ao hook e mostra o formulário", () => {
    jest.mocked(useProvidenciar).mockReturnValue({
      gravar: jest.fn(),
      recarregar: jest.fn(),
      formulario: {
        grupos: [],
        salvando: false,
        erro: undefined,
        sucesso: undefined,
        aoSalvar: jest.fn(),
        aoCancelar: jest.fn(),
      },
    });
    const entrada = {
      alvo: { clienteId: "c1" },
      itens: [],
      setores: [],
      voltarHref: "/clientes/c1",
    };
    render(<ProvidenciarContainer {...entrada} />);

    expect(useProvidenciar).toHaveBeenCalledWith(entrada);
    expect(screen.getByRole("form", { name: "Providências" })).toBeInTheDocument();
  });
});
