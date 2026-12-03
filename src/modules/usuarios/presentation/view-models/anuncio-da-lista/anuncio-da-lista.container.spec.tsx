import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { AnuncioDaListaContainer } from "./anuncio-da-lista.container";
import { useAnuncioDaLista } from "./use-anuncio-da-lista.hook";

function Acao({ focarLista }: { focarLista?: boolean }) {
  const anunciar = useAnuncioDaLista();
  return (
    <button type="button" onClick={() => anunciar("Feito.", { focarLista })}>
      agir
    </button>
  );
}

const renderizar = (focarLista?: boolean) =>
  render(
    <AnuncioDaListaContainer>
      <Acao focarLista={focarLista} />
    </AnuncioDaListaContainer>,
  );

describe("AnuncioDaListaContainer", () => {
  it("anuncia numa região de status que já está na tela", async () => {
    renderizar();
    const regiao = screen.getByRole("status");
    expect(regiao).toBeEmptyDOMElement();

    await userEvent.click(screen.getByRole("button", { name: "agir" }));

    expect(regiao).toHaveTextContent("Feito.");
    expect(screen.getByRole("button", { name: "agir" })).toHaveFocus();
  });

  it("quando a linha vai sumir, leva o foco à lista", async () => {
    renderizar(true);

    await userEvent.click(screen.getByRole("button", { name: "agir" }));

    expect(screen.getByRole("group", { name: "Lista de usuários" })).toHaveFocus();
  });
});
