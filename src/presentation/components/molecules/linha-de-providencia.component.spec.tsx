import { render, screen } from "@testing-library/react";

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

  it("só lê: a marcação é da tela Providenciar", () => {
    render(<LinhaDeProvidencia providencia={providencia} />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
