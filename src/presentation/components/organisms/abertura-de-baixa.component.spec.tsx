import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { AberturaDeBaixa } from "./abertura-de-baixa.component";

const CAMPOS = {
  dataDeFim: "",
  motivo: "",
  escritorioQueAssume: "",
  contatoNome: "",
  contatoTelefone: "",
};

const montar = (props: Partial<React.ComponentProps<typeof AberturaDeBaixa>> = {}) => {
  const funcoes = {
    aoMudar: jest.fn(),
    aoAbrir: jest.fn(),
    aoFechar: jest.fn(),
    aoConfirmar: jest.fn(),
  };
  render(
    <AberturaDeBaixa
      painelId="baixa"
      campos={CAMPOS}
      tamanhos={{ motivo: 1000, escritorioQueAssume: 200, contatoNome: 120, contatoTelefone: 20 }}
      pendente={false}
      {...funcoes}
      {...props}
    />,
  );
  return funcoes;
};

const confirmar = () =>
  screen.getByRole("button", { name: "Confirmar: abrir ficha de baixa", hidden: true });

describe("AberturaDeBaixa", () => {
  it("o botão abre o painel", async () => {
    const { aoAbrir } = montar();

    await userEvent.click(screen.getByRole("button", { name: "Abrir Ficha de baixa" }));

    expect(aoAbrir).toHaveBeenCalledTimes(1);
  });

  it("pede data de fim e motivo, e deixa o escritório e o contato como opcionais", () => {
    montar();

    expect(screen.getByLabelText(/Fim da responsabilidade/, { selector: "input" })).toBeRequired();
    expect(
      screen.getByLabelText("Motivo da baixa (obrigatório)", { selector: "textarea" }),
    ).toBeRequired();
    expect(screen.getByLabelText("Escritório que assume (opcional)")).not.toBeRequired();
    expect(screen.getByLabelText("Contato do escritório (opcional)")).not.toBeRequired();
    expect(screen.getByLabelText("Telefone do contato")).not.toBeRequired();
  });

  it("o confirmar fica livre e o erro de cada campo aparece no próprio campo", async () => {
    const { aoConfirmar } = montar({
      errosDosCampos: {
        dataDeFim: "Informe a data de fim da responsabilidade.",
        motivo: "Escreva o motivo da baixa.",
      },
    });

    await userEvent.click(confirmar(), { pointerEventsCheck: 0 });

    expect(aoConfirmar).toHaveBeenCalledTimes(1);
    const data = screen.getByLabelText(/Fim da responsabilidade/, { selector: "input" });
    const motivo = screen.getByLabelText("Motivo da baixa (obrigatório)", {
      selector: "textarea",
    });
    expect(data).toBeInvalid();
    expect(data).toHaveAccessibleDescription("Informe a data de fim da responsabilidade.");
    expect(motivo).toBeInvalid();
    expect(motivo).toHaveAccessibleDescription("Escreva o motivo da baixa.");
  });

  it("avisa o que digitou nos campos e mostra o erro", async () => {
    const { aoMudar } = montar({ erro: "Não foi possível abrir." });

    await userEvent.type(screen.getByLabelText("Escritório que assume (opcional)"), "A");

    expect(aoMudar).toHaveBeenCalledWith({ escritorioQueAssume: "A" });
    expect(screen.getByText("Não foi possível abrir.")).toBeInTheDocument();
  });
});
