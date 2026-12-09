import { render, screen } from "@testing-library/react";

import { CartaoDosDadosDoCliente } from "./cartao-dos-dados-do-cliente.component";

describe("CartaoDosDadosDoCliente", () => {
  it("avisa uma vez dos obrigatórios antes do conteúdo recebido", () => {
    render(<CartaoDosDadosDoCliente>Contrato social</CartaoDosDadosDoCliente>);

    expect(screen.getAllByText(/são obrigatórios/)).toHaveLength(1);
    expect(screen.getByText("Contrato social")).toBeInTheDocument();
  });
});
