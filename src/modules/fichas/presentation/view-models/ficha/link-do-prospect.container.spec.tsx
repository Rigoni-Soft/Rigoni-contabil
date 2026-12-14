import { fireEvent, render, screen } from "@testing-library/react";

import { LinkDoProspectContainer } from "./link-do-prospect.container";
import { useLinkDoProspect } from "./use-link-do-prospect.hook";

jest.mock("./use-link-do-prospect.hook", () => ({ useLinkDoProspect: jest.fn() }));

const comVisivel = (visivel: boolean) =>
  jest.mocked(useLinkDoProspect).mockReturnValue({
    visivel,
    carregando: false,
    situacao: undefined,
    novo: undefined,
    erro: undefined,
    refDoTitulo: { current: null },
    gerar: { ocupado: false, aoAcionar: jest.fn() },
    reabrir: undefined,
    revogar: undefined,
    gerarOutro: undefined,
  });

describe("LinkDoProspectContainer", () => {
  it("monta o cartão para quem cuida do link", () => {
    comVisivel(true);
    render(<LinkDoProspectContainer />);

    expect(screen.getByRole("button", { name: "Gerar link" })).toBeInTheDocument();
  });

  it("Gerar link aciona o hook", () => {
    const aoAcionar = jest.fn();
    comVisivel(true);
    jest
      .mocked(useLinkDoProspect)
      .mockReturnValue({ ...useLinkDoProspect(), gerar: { ocupado: false, aoAcionar } });
    render(<LinkDoProspectContainer />);

    fireEvent.click(screen.getByRole("button", { name: "Gerar link" }));

    expect(aoAcionar).toHaveBeenCalledTimes(1);
  });

  it("não monta nada para os demais", () => {
    comVisivel(false);
    const { container } = render(<LinkDoProspectContainer />);

    expect(container).toBeEmptyDOMElement();
  });
});
