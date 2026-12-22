import { render, screen } from "@testing-library/react";

import { AcaoDeNovaFicha } from "./acao-de-nova-ficha.component";

describe("AcaoDeNovaFicha", () => {
  it("leva à tela de nova Ficha, que só grava ao salvar o primeiro passo", () => {
    render(<AcaoDeNovaFicha />);

    expect(screen.getByRole("link", { name: "Novo formulário de abertura" })).toHaveAttribute(
      "href",
      "/admin/formularios/nova",
    );
  });

  it("leva à abertura da transferência, que começa pelo CNPJ", () => {
    render(<AcaoDeNovaFicha />);

    expect(screen.getByRole("link", { name: "Novo formulário de transferência" })).toHaveAttribute(
      "href",
      "/admin/formularios/nova-transferencia",
    );
  });
});
