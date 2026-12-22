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
      tamanhoDoMotivo={1000}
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

  it.each([
    ["sem motivo", { dataDeFim: "2027-01-31", motivo: "  " }],
    ["sem data", { dataDeFim: "", motivo: "Encerrou" }],
  ])("%s, não confirma", async (_nome, parcial) => {
    const { aoConfirmar } = montar({ campos: { ...CAMPOS, ...parcial } });

    await userEvent.click(confirmar(), { pointerEventsCheck: 0 });

    expect(confirmar()).toHaveAttribute("aria-disabled", "true");
    expect(aoConfirmar).not.toHaveBeenCalled();
  });

  it("com data e motivo, confirma", async () => {
    const { aoConfirmar } = montar({
      campos: { ...CAMPOS, dataDeFim: "2027-01-31", motivo: "Encerrou" },
    });

    await userEvent.click(confirmar(), { pointerEventsCheck: 0 });

    expect(aoConfirmar).toHaveBeenCalledTimes(1);
  });

  it("avisa o que digitou nos campos e mostra o erro", async () => {
    const { aoMudar } = montar({ erro: "Não foi possível abrir." });

    await userEvent.type(screen.getByLabelText("Escritório que assume (opcional)"), "A");

    expect(aoMudar).toHaveBeenCalledWith({ escritorioQueAssume: "A" });
    expect(screen.getByText("Não foi possível abrir.")).toBeInTheDocument();
  });
});
