import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { AnuncioDaListaContainer } from "./anuncio-da-lista.container";
import { useAnuncioDaLista } from "./anuncio-da-lista.context";

const anunciar = jest.fn();
jest.mock("./use-regiao-de-anuncio.hook", () => ({
  useRegiaoDeAnuncio: () => ({ anunciar, mensagem: "Feito.", refDaLista: { current: null } }),
}));

function Acao() {
  const anunciarNaLista = useAnuncioDaLista();
  return (
    <button type="button" onClick={() => anunciarNaLista("Pronto.", { focarLista: true })}>
      agir
    </button>
  );
}

describe("AnuncioDaListaContainer", () => {
  it("liga o hook à região de status e às ações da lista", async () => {
    render(
      <AnuncioDaListaContainer>
        <Acao />
      </AnuncioDaListaContainer>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Feito.");

    await userEvent.click(screen.getByRole("button", { name: "agir" }));

    expect(anunciar).toHaveBeenCalledWith("Pronto.", { focarLista: true });
  });
});
