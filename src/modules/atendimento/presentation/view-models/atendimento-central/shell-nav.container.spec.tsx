import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ROTA_POR_SETOR } from "@/shared/kernel/setores";

import { ShellNavContainer } from "./shell-nav.container";

const push = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
jest.mock("./use-pendentes-do-menu.hook", () => ({
  usePendentesDoMenu: () => ({ total: 3, pronto: true }),
}));
jest.mock("./use-anuncio-do-menu.hook", () => ({ useAnuncioDoMenu: () => "na fila" }));

describe("ShellNavContainer", () => {
  it("mostra os pendentes e o anúncio do hook", () => {
    render(<ShellNavContainer setores={[]} rotaAtual="/inicio" />);

    expect(screen.getByRole("link", { name: "Atendimento, 3 pendentes" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("na fila");
  });

  it("escolher um Setor com tela navega pelo router", async () => {
    ROTA_POR_SETOR.contabil = "/contabil";
    ROTA_POR_SETOR.financeiro = "/financeiro";
    try {
      render(
        <ShellNavContainer
          setores={[
            { slug: "simples_nacional", nome: "Simples Nacional" },
            { slug: "contabil", nome: "Contábil" },
            { slug: "financeiro", nome: "Financeiro" },
            { slug: "rh", nome: "RH" },
          ]}
          rotaAtual="/inicio"
        />,
      );

      await userEvent.selectOptions(screen.getByLabelText("Ir para o Setor"), "simples_nacional");

      expect(push).toHaveBeenCalledWith("/simples-nacional");
    } finally {
      delete ROTA_POR_SETOR.contabil;
      delete ROTA_POR_SETOR.financeiro;
    }
  });
});
