import { fireEvent, render, screen } from "@testing-library/react";

import { AnexarAlteracaoContratualDoCliente } from "./anexar-alteracao-contratual-do-cliente.component";

describe("AnexarAlteracaoContratualDoCliente", () => {
  const aoMudar = jest.fn();
  const aoEscolher = jest.fn();

  beforeEach(() => {
    aoMudar.mockReset();
    aoEscolher.mockReset();
    render(
      <AnexarAlteracaoContratualDoCliente
        numero="4"
        data="2026-12-16"
        hoje="2026-12-16"
        aoMudar={aoMudar}
        aoEscolher={aoEscolher}
        aceitar=".pdf"
        ocupado={false}
      />,
    );
  });

  it("mostra o número sugerido e deixa corrigir", () => {
    const numero = screen.getByLabelText(/Número/);

    expect(numero).toHaveValue(4);
    fireEvent.change(numero, { target: { value: "7" } });
    expect(aoMudar).toHaveBeenCalledWith({ numero: "7" });
  });

  it("pede a data, sem aceitar data futura", () => {
    const data = screen.getByLabelText(/Data da alteração/);

    expect(data).toHaveAttribute("max", "2026-12-16");
    fireEvent.change(data, { target: { value: "2026-11-30" } });
    expect(aoMudar).toHaveBeenCalledWith({ data: "2026-11-30" });
  });

  it("com impedimento, desabilita o anexo e liga o motivo ao campo de arquivo", () => {
    render(
      <AnexarAlteracaoContratualDoCliente
        numero=""
        data=""
        hoje="2026-12-16"
        impedimento="Informe o número e a data da alteração contratual."
        aoMudar={aoMudar}
        aoEscolher={aoEscolher}
        aceitar=".pdf"
        ocupado={false}
      />,
    );

    const arquivo = screen.getAllByLabelText("Anexar alteração contratual")[1];
    expect(arquivo).toHaveAttribute("aria-disabled", "true");
    expect(arquivo).toHaveAccessibleDescription(
      "Informe o número e a data da alteração contratual.",
    );
  });

  it("entrega o arquivo escolhido", () => {
    const arquivo = new File(["x"], "a.pdf", { type: "application/pdf" });

    fireEvent.change(screen.getByLabelText("Anexar alteração contratual"), {
      target: { files: [arquivo] },
    });

    expect(aoEscolher).toHaveBeenCalledWith(arquivo);
  });
});
