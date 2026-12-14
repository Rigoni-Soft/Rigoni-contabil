import { fireEvent, render, screen } from "@testing-library/react";

import { LinkDoProspectContainer } from "./link-do-prospect.container";
import { useLinkDoProspect } from "./use-link-do-prospect.hook";

jest.mock("./use-link-do-prospect.hook", () => ({ useLinkDoProspect: jest.fn() }));

const comVisivel = (visivel: boolean, aoAcionar = jest.fn()) =>
  jest.mocked(useLinkDoProspect).mockReturnValue({
    visivel,
    carregando: false,
    situacao: undefined,
    link: undefined,
    erro: undefined,
    gerar: { ocupado: false, aoAcionar },
    revogar: undefined,
    confirmacao: {
      painelId: "revogar-link",
      pendente: false,
      aoAbrir: jest.fn(),
      aoFechar: jest.fn(),
      aoConfirmar: jest.fn(),
    },
  });

describe("LinkDoProspectContainer", () => {
  it("o botão da ação de quem cuida do link aciona o hook", () => {
    const aoAcionar = jest.fn();
    comVisivel(true, aoAcionar);
    render(<LinkDoProspectContainer />);

    fireEvent.click(screen.getByRole("button", { name: "Link de formulário" }));

    expect(aoAcionar).toHaveBeenCalledTimes(1);
  });

  it("não monta nada para os demais", () => {
    comVisivel(false);
    const { container } = render(<LinkDoProspectContainer />);

    expect(container).toBeEmptyDOMElement();
  });
});
