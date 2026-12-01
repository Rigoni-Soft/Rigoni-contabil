import { render, screen } from "@testing-library/react";

import { AtendimentoTemplate } from "./atendimento-template.component";

function montar() {
  render(
    <AtendimentoTemplate
      header={<header>topo</header>}
      nav={<nav>abas</nav>}
      lista={<p>lista</p>}
      chat={<p>chat</p>}
      acoes={null}
    />,
  );
}

describe("AtendimentoTemplate", () => {
  it("tem um h1 para leitor de tela dentro do main", () => {
    montar();

    expect(screen.getByRole("heading", { level: 1, name: "Atendimento" })).toBeInTheDocument();
    expect(screen.getByRole("main")).toContainElement(
      screen.getByRole("heading", { level: 1, name: "Atendimento" }),
    );
  });

  it("o link de pular leva ao main", () => {
    montar();

    const link = screen.getByRole("link", { name: "Pular para o conteúdo" });
    expect(link).toHaveAttribute("href", `#${screen.getByRole("main").id}`);
  });
});
