import { render, screen } from "@testing-library/react";

import { LinhaDeLista } from "./linha-de-lista.component";

const renderizar = (esmaecida?: boolean) =>
  render(
    <ul>
      <LinhaDeLista
        href="/destino"
        nome="Nome do item"
        apoio="Apoio do item"
        esmaecida={esmaecida}
        selos={<span>Selo</span>}
        acao="Abrir"
      />
    </ul>,
  );

describe("LinhaDeLista", () => {
  it("é um item de lista cuja linha inteira leva ao destino, com nome, apoio, selos e ação", () => {
    renderizar();

    const link = screen.getByRole("link");
    expect(screen.getByRole("listitem")).toContainElement(link);
    expect(link).toHaveAttribute("href", "/destino");
    expect(link).toHaveTextContent("Nome do item");
    expect(link).toHaveTextContent("Apoio do item");
    expect(link).toHaveTextContent("Selo");
    expect(link).toHaveTextContent("Abrir");
  });

  it("apaga o nome só quando esmaecida", () => {
    const { unmount } = renderizar();
    expect(screen.getByText("Nome do item")).not.toHaveClass("text-muted-foreground");
    unmount();

    renderizar(true);
    expect(screen.getByText("Nome do item")).toHaveClass("text-muted-foreground");
  });
});
