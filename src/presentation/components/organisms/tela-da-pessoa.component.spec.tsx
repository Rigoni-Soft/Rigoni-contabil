import { render, screen } from "@testing-library/react";

import { TelaDaPessoa } from "./tela-da-pessoa.component";

describe("TelaDaPessoa", () => {
  it("mostra os dados, a situação e a área de ações, sem Salvar", () => {
    render(
      <TelaDaPessoa
        email="ana@x.local"
        papel="lider_setor"
        setor="RH"
        desativado={false}
        desativacaoPendente={false}
        acoes={<button type="button">Rebaixar</button>}
      />,
    );

    expect(screen.getByRole("heading", { name: "Ações" })).toBeInTheDocument();
    expect(screen.getByText("Líder de setor")).toBeInTheDocument();
    expect(screen.getByText("RH")).toBeInTheDocument();
    expect(screen.getByText("Ativo")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Rebaixar" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /salvar/i })).not.toBeInTheDocument();
  });

  it("avisa a desativação pendente", () => {
    render(
      <TelaDaPessoa
        email="ana@x.local"
        papel="funcionario"
        setor="RH"
        desativado
        desativacaoPendente
        acoes={null}
      />,
    );

    expect(screen.getByText("Desativado")).toBeInTheDocument();
    expect(screen.getByText(/conclusão pendente/)).toBeInTheDocument();
  });
});
