import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { SinoNotificacoesContainer } from "./sino-notificacoes.container";

const aoAbrir = jest.fn();
const aoFechar = jest.fn();
const aoSelecionar = jest.fn();
const NOTIFICACAO = {
  id: "a1",
  titulo: "Novo Cliente no Cadastro operacional",
  quando: "22/10/2026, 12:30",
  visto: false,
  href: "/clientes/c1",
};

jest.mock("./use-sino-notificacoes.hook", () => ({
  useSinoNotificacoes: () => ({
    contador: 2,
    anuncio: "",
    notificacoes: [NOTIFICACAO],
    estado: "pronto",
    temMais: false,
    carregandoMais: false,
    aoAbrir,
    aoFechar,
    aoSelecionar,
    aoCarregarMais: jest.fn(),
    aoTentarDeNovo: jest.fn(),
  }),
}));

describe("SinoNotificacoesContainer", () => {
  it("entrega à View o que o hook devolve e liga as ações do usuário ao hook", async () => {
    render(<SinoNotificacoesContainer usuarioId="u1" />);
    document.querySelector("dialog")?.setAttribute("open", "");

    expect(screen.getByTestId("selo-notificacoes")).toHaveTextContent("2");
    await userEvent.click(screen.getByRole("button", { name: /Notificações, 2/ }));
    expect(aoAbrir).toHaveBeenCalledTimes(1);

    await userEvent.click(screen.getByRole("button", { name: /Novo Cliente/ }));
    expect(aoSelecionar).toHaveBeenCalledWith(NOTIFICACAO);

    await userEvent.click(screen.getByRole("button", { name: "Fechar notificações" }));
    expect(aoFechar).toHaveBeenCalledTimes(1);
  });
});
