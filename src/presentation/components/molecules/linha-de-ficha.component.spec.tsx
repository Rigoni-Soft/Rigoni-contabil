import { render, screen, within } from "@testing-library/react";

import { LinhaDeFicha } from "./linha-de-ficha.component";

describe("LinhaDeFicha", () => {
  it("mostra nome, tipo, estado e abre a Ficha", () => {
    render(
      <ul>
        <LinhaDeFicha
          id="abc"
          href="/fichas/abc"
          nome="Padaria Pão Quente Ltda"
          tipo="Abertura"
          estado="Rascunho"
          atualizadaEm="10/12/2026 10:00"
        />
      </ul>,
    );

    const linha = screen.getByRole("link", { name: /Padaria Pão Quente Ltda/ });
    expect(linha).toHaveAttribute("href", "/fichas/abc");
    expect(linha).toHaveTextContent("Abertura · atualizada em 10/12/2026 10:00");
    expect(within(linha).getByText("Rascunho")).toBeInTheDocument();
  });

  const linhaDoSocietario = (hrefDeProvidenciar?: string) =>
    render(
      <ul>
        <LinhaDeFicha
          id="abc"
          href="/f/abc?de=fila#topo"
          nome="Padaria"
          tipo="Abertura"
          estado="Confirmado"
          acoes={{ hrefDeVerificar: "/f/abc", hrefDeProvidenciar }}
        />
      </ul>,
    );

  it("sem verificação, Providenciar fica bloqueado e diz o motivo", () => {
    linhaDoSocietario();

    const botao = screen.getByRole("button", { name: "Providenciar Padaria" });
    expect(botao).toHaveAttribute("aria-disabled", "true");
    expect(botao).toHaveAccessibleDescription("Verifique o formulário primeiro.");
  });

  it("verificada, Providenciar leva à tela das providências", () => {
    linhaDoSocietario("/f/abc/providencias");

    expect(screen.getByRole("link", { name: "Providenciar Padaria" })).toHaveAttribute(
      "href",
      "/f/abc/providencias",
    );
  });
});
