import { render, screen } from "@testing-library/react";

import { LinkIndisponivel } from "./link-indisponivel.component";

describe("LinkIndisponivel", () => {
  it("diz que o link não está mais disponível, sem levar a outra tela", () => {
    render(<LinkIndisponivel />);

    expect(screen.getByRole("heading")).toHaveTextContent("Este link não está mais disponível");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("na falha de carga, pede para atualizar", () => {
    render(<LinkIndisponivel falhou />);

    expect(screen.getByText("Atualize a página em alguns instantes.")).toBeInTheDocument();
  });
});
