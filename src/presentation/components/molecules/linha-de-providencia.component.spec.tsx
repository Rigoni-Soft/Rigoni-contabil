import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { LinhaDeProvidencia, type ProvidenciaNaLista } from "./linha-de-providencia.component";

const providencia: ProvidenciaNaLista = {
  chave: "codigo_do_simples",
  nome: "Código do Simples Nacional",
  estadoRotulo: "A fazer",
  detalhes: ["Data 15/12/2026", "Protocolo 123"],
  observacao: "Aguardando o contador",
  prazo: { texto: "Vence em 5 dias", vencida: false },
};

describe("LinhaDeProvidencia", () => {
  it("mostra nome, estado, detalhes, observação e prazo", () => {
    render(<LinhaDeProvidencia providencia={providencia} />);

    expect(screen.getByText("Código do Simples Nacional")).toBeInTheDocument();
    expect(screen.getByText("A fazer")).toBeInTheDocument();
    expect(screen.getByText("Data 15/12/2026 · Protocolo 123")).toBeInTheDocument();
    expect(screen.getByText("Aguardando o contador")).toBeInTheDocument();
    expect(screen.getByText("Vence em 5 dias")).toBeInTheDocument();
  });

  it("sem ação de editar, só lê", () => {
    render(<LinhaDeProvidencia providencia={providencia} />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("o botão de editar leva o nome da providência e dispara a edição", async () => {
    const aoEditar = jest.fn();
    render(<LinhaDeProvidencia providencia={providencia} aoEditar={aoEditar} />);

    await userEvent.click(
      screen.getByRole("button", { name: "Editar Código do Simples Nacional" }),
    );

    expect(aoEditar).toHaveBeenCalledTimes(1);
  });
});
