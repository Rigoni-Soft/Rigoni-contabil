import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { PendenciasDaFicha } from "./pendencias-da-ficha.component";

const base = { pendencias: [], enviada: false, aoIrParaPasso: jest.fn() };

describe("PendenciasDaFicha", () => {
  it("lista as pendências por passo, cada uma com o link para o passo", async () => {
    const aoIrParaPasso = jest.fn();
    render(
      <PendenciasDaFicha
        {...base}
        aoIrParaPasso={aoIrParaPasso}
        pendencias={[
          { passoId: "empresa", rotulo: "Empresa", mensagens: ["Informe a data."] },
          { passoId: "contatos", rotulo: "Contatos", mensagens: ["Informe um canal."] },
        ]}
      />,
    );

    expect(screen.getByText("Informe a data.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Ir para Contatos" }));

    expect(aoIrParaPasso).toHaveBeenCalledWith("contatos");
  });

  it("sem pendência, avisa que não há nada pendente", () => {
    render(<PendenciasDaFicha {...base} />);

    expect(screen.getByText("Nada pendente.")).toBeInTheDocument();
  });

  it("enviada, avisa que a Ficha foi enviada", () => {
    render(<PendenciasDaFicha {...base} enviada />);

    expect(screen.getByText("O formulário foi enviado.")).toBeInTheDocument();
  });
});
