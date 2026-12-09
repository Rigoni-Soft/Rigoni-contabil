import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { RevisaoDaFicha } from "./revisao-da-ficha.component";

const base = {
  pendencias: [],
  podeEnviar: true,
  enviando: false,
  enviada: false,
  aoIrParaPasso: jest.fn(),
  aoEnviar: jest.fn(),
  aoVoltar: jest.fn(),
};

describe("RevisaoDaFicha", () => {
  it("lista as pendências por passo, cada uma com o link para o passo", async () => {
    const aoIrParaPasso = jest.fn();
    render(
      <RevisaoDaFicha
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
    render(<RevisaoDaFicha {...base} />);

    expect(screen.getByText("Nada pendente.")).toBeInTheDocument();
  });

  it("Enviar só está na revisão e envia quando os mínimos estão preenchidos", async () => {
    const aoEnviar = jest.fn();
    render(<RevisaoDaFicha {...base} aoEnviar={aoEnviar} />);

    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));

    expect(aoEnviar).toHaveBeenCalledTimes(1);
  });

  it("sem os mínimos o Enviar fica inativo e não envia", async () => {
    const aoEnviar = jest.fn();
    render(<RevisaoDaFicha {...base} podeEnviar={false} aoEnviar={aoEnviar} />);

    const botao = screen.getByRole("button", { name: "Enviar" });
    await userEvent.click(botao);

    expect(botao).toHaveAttribute("aria-disabled", "true");
    expect(aoEnviar).not.toHaveBeenCalled();
  });

  it("enviada, não oferece mais o Enviar", () => {
    render(<RevisaoDaFicha {...base} enviada />);

    expect(screen.queryByRole("button", { name: "Enviar" })).not.toBeInTheDocument();
    expect(screen.getByText("A Ficha foi enviada.")).toBeInTheDocument();
  });

  it("mostra o erro e volta ao passo anterior", async () => {
    const aoVoltar = jest.fn();
    render(<RevisaoDaFicha {...base} erro="Não foi possível enviar." aoVoltar={aoVoltar} />);

    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível enviar.");
    await userEvent.click(screen.getByRole("button", { name: "Anterior" }));
    expect(aoVoltar).toHaveBeenCalled();
  });
});
