import { render, screen } from "@testing-library/react";

import { CardsDoSocietario } from "./cards-do-societario.component";

const CARDS = [
  {
    id: "para-concluir",
    titulo: "Formulários para concluir",
    quantidade: 4,
    href: "/admin/formularios",
  },
  {
    id: "vencidas",
    titulo: "Providências vencidas",
    quantidade: 2,
    href: "/societario/providencias?filtro=vencidas",
  },
  {
    id: "vencem-em-7-dias",
    titulo: "Vencem em 7 dias",
    quantidade: 0,
    href: "/societario/providencias?filtro=vencem_em_7_dias",
  },
];

describe("CardsDoSocietario", () => {
  it("mostra cada card com a contagem e leva à lista dele", () => {
    render(<CardsDoSocietario cards={CARDS} />);

    const vencidas = screen.getByRole("link", { name: /Providências vencidas/ });
    expect(vencidas).toHaveAttribute("href", "/societario/providencias?filtro=vencidas");
    expect(vencidas).toHaveTextContent("2");
    expect(screen.getByRole("link", { name: /Formulários para concluir/ })).toHaveAttribute(
      "href",
      "/admin/formularios",
    );
    expect(screen.getByRole("link", { name: /Vencem em 7 dias/ })).toHaveTextContent("0");
  });

  it("agrupa os cards numa navegação nomeada", () => {
    render(<CardsDoSocietario cards={CARDS} />);

    expect(screen.getByRole("navigation", { name: "Resumo do Societário" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });
});
