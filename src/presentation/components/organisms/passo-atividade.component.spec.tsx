import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import type { AtividadeDoPasso } from "@/presentation/components/molecules/resultado-de-atividade.component";

import { PassoAtividade } from "./passo-atividade.component";

const PADARIA: AtividadeDoPasso = {
  cnae: "4721102",
  cnaeFormatado: "4721-1/02",
  descricao: "Padaria e confeitaria",
  regime: "Simples Nacional",
  anexos: ["I"],
  fatorR: false,
};
const CONSULTORIA: AtividadeDoPasso = {
  cnae: "7020400",
  cnaeFormatado: "7020-4/00",
  descricao: "Consultoria em gestão empresarial",
  regime: "Simples Nacional",
  anexos: ["III", "V"],
  fatorR: true,
};

function montar(parcial: Partial<React.ComponentProps<typeof PassoAtividade>> = {}) {
  const props = {
    termo: "",
    aoMudarTermo: jest.fn(),
    aoFecharBusca: jest.fn(),
    buscando: false,
    resultados: [PADARIA, CONSULTORIA],
    escolhidas: [],
    ocupado: false,
    aoDefinirPrincipal: jest.fn(),
    aoAdicionarSecundaria: jest.fn(),
    aoRemover: jest.fn(),
    ...parcial,
  };
  render(<PassoAtividade {...props} />);
  return props;
}

describe("PassoAtividade", () => {
  it("a busca entrega o termo digitado", async () => {
    const { aoMudarTermo } = montar();

    await userEvent.setup().type(screen.getByLabelText("Descrição ou CNAE"), "p");

    expect(aoMudarTermo).toHaveBeenCalledWith("p");
  });

  it("o resultado mostra o regime, os anexos e o Fator R como etiquetas informativas", () => {
    montar();

    expect(screen.getByText("Padaria e confeitaria")).toBeInTheDocument();
    expect(screen.getAllByText("Simples Nacional")).toHaveLength(2);
    expect(screen.getByText("Anexo I")).toBeInTheDocument();
    expect(screen.getByText("Anexo III, V")).toBeInTheDocument();
    expect(screen.getAllByText("Fator R")).toHaveLength(1);
    expect(screen.queryByText(/vedad/i)).not.toBeInTheDocument();
  });

  it("marcar como principal entrega o CNAE escolhido", async () => {
    const { aoDefinirPrincipal } = montar();

    await userEvent
      .setup()
      .click(screen.getAllByRole("button", { name: /^Definir como principal/ })[0]);

    expect(aoDefinirPrincipal).toHaveBeenCalledWith("4721102");
  });

  it("várias secundárias podem ser adicionadas, uma de cada vez", async () => {
    const { aoAdicionarSecundaria } = montar();
    const usuario = userEvent.setup();

    await usuario.click(screen.getAllByRole("button", { name: /^Adicionar como secundária/ })[0]);
    await usuario.click(screen.getAllByRole("button", { name: /^Adicionar como secundária/ })[1]);

    expect(aoAdicionarSecundaria).toHaveBeenNthCalledWith(1, "4721102");
    expect(aoAdicionarSecundaria).toHaveBeenNthCalledWith(2, "7020400");
  });

  it("a principal escolhida aparece à parte, sem oferecer a si mesma como principal", () => {
    montar({
      escolhidas: [{ ...PADARIA, principal: true }],
      resultados: [PADARIA],
    });

    const principal = screen.getByRole("heading", { name: "Atividade principal" }).parentElement;
    expect(within(principal as HTMLElement).getByText("Padaria e confeitaria")).toBeInTheDocument();
    expect(within(principal as HTMLElement).getByText("Principal")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /^Definir como principal/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /^Adicionar como secundária/ }),
    ).not.toBeInTheDocument();
  });

  it("remover entrega o CNAE da atividade escolhida", async () => {
    const { aoRemover } = montar({
      resultados: [],
      escolhidas: [{ ...PADARIA, principal: true }, CONSULTORIA],
    });

    await userEvent.setup().click(screen.getAllByRole("button", { name: /^Remover/ })[1]);

    expect(aoRemover).toHaveBeenCalledWith("7020400");
  });

  it("sem atividade escolhida, avisa o que falta", () => {
    montar({ resultados: [] });

    expect(screen.getByText("Nenhuma atividade principal escolhida.")).toBeInTheDocument();
    expect(screen.getByText("Nenhuma atividade secundária escolhida.")).toBeInTheDocument();
  });

  it("mostra o aviso de busca e o erro", () => {
    montar({ buscando: true, erro: "Falha ao buscar atividades." });

    expect(screen.getByText("Buscando…")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Falha ao buscar atividades.");
    expect(screen.getByLabelText("Descrição ou CNAE")).toHaveAccessibleDescription(
      "Falha ao buscar atividades.",
    );
    expect(screen.getByLabelText("Descrição ou CNAE")).toBeInvalid();
  });

  it("na busca, o resultado já escolhido leva a etiqueta da sua escolha", () => {
    montar({
      escolhidas: [
        { ...PADARIA, principal: true },
        { ...CONSULTORIA, principal: false },
      ],
    });

    const lista = screen.getAllByRole("list")[0];
    expect(within(lista).getByText("Principal")).toBeInTheDocument();
    expect(within(lista).getByText("Secundária")).toBeInTheDocument();
  });

  it("busca de 3 ou mais caracteres sem retorno avisa que nada foi encontrado", () => {
    montar({ termo: "xyz", resultados: [] });

    expect(screen.getByRole("status")).toHaveTextContent("Nenhuma atividade encontrada.");
  });

  it("com termo, 'Fechar busca' e a tecla Esc fecham a busca; sem termo, o botão não aparece", async () => {
    const usuario = userEvent.setup();
    const props = montar({ termo: "padaria" });

    await usuario.click(screen.getByRole("button", { name: "Fechar busca" }));
    expect(props.aoFecharBusca).toHaveBeenCalledTimes(1);

    await usuario.type(screen.getByLabelText("Descrição ou CNAE"), "{Escape}");
    expect(props.aoFecharBusca).toHaveBeenCalledTimes(2);
  });

  it("'Fechar busca' devolve o foco ao campo de busca", async () => {
    const usuario = userEvent.setup();
    montar({ termo: "padaria" });

    await usuario.click(screen.getByRole("button", { name: "Fechar busca" }));

    expect(screen.getByLabelText("Descrição ou CNAE")).toHaveFocus();
  });

  it("sem termo não há 'Fechar busca'", () => {
    montar({ termo: "" });
    expect(screen.queryByRole("button", { name: "Fechar busca" })).not.toBeInTheDocument();
  });

  it("termo curto ou busca em andamento não diz que nada foi encontrado", () => {
    montar({ termo: "xy", resultados: [] });
    expect(screen.queryByText("Nenhuma atividade encontrada.")).not.toBeInTheDocument();
  });
});
