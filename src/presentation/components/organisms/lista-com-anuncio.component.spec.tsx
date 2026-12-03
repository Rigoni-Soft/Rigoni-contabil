import { createRef } from "react";
import { render, screen } from "@testing-library/react";

import { ListaComAnuncio } from "./lista-com-anuncio.component";

describe("ListaComAnuncio", () => {
  it("a lista aceita foco pelo ref e a mensagem fica numa região de status", () => {
    const refDaLista = createRef<HTMLDivElement>();
    render(
      <ListaComAnuncio refDaLista={refDaLista} mensagem="Feito.">
        <p>linhas</p>
      </ListaComAnuncio>,
    );

    refDaLista.current?.focus();

    expect(screen.getByRole("group", { name: "Lista de usuários" })).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent("Feito.");
  });
});
