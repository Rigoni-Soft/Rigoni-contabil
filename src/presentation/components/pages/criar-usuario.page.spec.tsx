import { render, screen } from "@testing-library/react";

import { CriarUsuarioPage } from "./criar-usuario.page";

describe("CriarUsuarioPage", () => {
  it.each([
    [false, "Cadastrar Líder ou Funcionário"],
    [true, "Não foi possível carregar os Setores"],
  ])("o título diz o que está na tela (falhou: %s)", (falhou, titulo) => {
    render(<CriarUsuarioPage header={null} formulario={null} falhou={falhou} />);

    expect(screen.getByRole("heading", { level: 1, name: titulo })).toBeInTheDocument();
  });
});
