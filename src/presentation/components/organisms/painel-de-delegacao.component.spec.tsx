import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { PainelDeDelegacao, type PainelDeDelegacaoProps } from "./painel-de-delegacao.component";

function montar(sobrescritas: Partial<PainelDeDelegacaoProps> = {}) {
  const props: PainelDeDelegacaoProps = {
    painelId: "p",
    pendente: false,
    aoAbrir: jest.fn(),
    aoFechar: jest.fn(),
    aoConfirmar: jest.fn(),
    lideres: [{ id: "l1", rotulo: "Rita (Líder do ADM)" }],
    liderId: "",
    aoEscolher: jest.fn(),
    ...sobrescritas,
  };
  render(<PainelDeDelegacao {...props} />);
  return props;
}

const confirmar = () =>
  userEvent.click(screen.getByRole("button", { name: "Confirmar: delegar", hidden: true }), {
    pointerEventsCheck: 0,
  });

describe("PainelDeDelegacao", () => {
  it("sem Líder escolhido, não delega", async () => {
    const props = montar();

    await confirmar();

    expect(props.aoConfirmar).not.toHaveBeenCalled();
  });

  it("escolhe o Líder e delega", async () => {
    const props = montar({ liderId: "l1" });

    await userEvent.selectOptions(screen.getByLabelText("Líder"), "l1");
    await confirmar();

    expect(props.aoEscolher).toHaveBeenCalledWith("l1");
    expect(props.aoConfirmar).toHaveBeenCalled();
  });

  it("enquanto carrega, diz que está carregando", () => {
    montar({ lideres: undefined });

    expect(screen.getByText("Carregando os Líderes…")).toBeInTheDocument();
  });
});
