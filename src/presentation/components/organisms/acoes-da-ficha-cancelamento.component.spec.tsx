import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { AcoesDaFicha, type AcoesDaFichaProps } from "./acoes-da-ficha.component";

const comAceite = () => ({
  painelId: "painel-aceite",
  pendente: false,
  aoAbrir: jest.fn(),
  aoFechar: jest.fn(),
  aoConfirmar: jest.fn(),
  textos: {
    titulo: "Aceitar o cancelamento",
    rotulo: "Aceitar cancelamento",
    rotuloEmCurso: "Aceitando…",
    aviso: "Não há como desfazer.",
  },
});
const comMotivo = (rotulo: string, motivo = "") => ({
  painelId: `painel-${rotulo}`,
  pendente: false,
  aoAbrir: jest.fn(),
  aoFechar: jest.fn(),
  aoConfirmar: jest.fn(),
  motivo,
  textos: { titulo: rotulo, rotulo, rotuloEmCurso: "Enviando…", campo: "Motivo (obrigatório)" },
  tamanhoMaximo: 1000,
  aoMudarMotivo: jest.fn(),
});

const montar = (props: Partial<AcoesDaFichaProps> = {}) =>
  render(<AcoesDaFicha situacao="Confirmada" {...props} />);

const confirmarCancelamento = () =>
  screen.getByRole("button", { name: "Confirmar: cancelar formulário", hidden: true });
const botoes = () => screen.queryAllByRole("button").map((botao) => botao.textContent);

describe("AcoesDaFicha: cancelamento", () => {
  it("antes da confirmação, Admin e ADM veem só Cancelar formulário", () => {
    montar({ cancelar: comMotivo("Cancelar formulário") });

    expect(botoes()).toEqual(["Cancelar formulário"]);
  });

  it("depois da confirmação, veem Pedir cancelamento; o Líder do Societário vê Aceitar e Negar", () => {
    montar({
      pedirCancelamento: comMotivo("Pedir cancelamento"),
      aceitarCancelamento: comAceite(),
      negarCancelamento: comMotivo("Negar"),
    });

    expect(botoes()).toEqual(["Aceitar cancelamento", "Negar", "Pedir cancelamento"]);
  });

  it("passado o ponto sem volta o botão de pedir não chega à tela", () => {
    montar({ negarCancelamento: comMotivo("Negar") });

    expect(screen.queryByRole("button", { name: "Pedir cancelamento", hidden: true })).toBeNull();
    expect(botoes()).toEqual(["Negar"]);
  });

  it("mostra o pedido pendente com quem pediu e a justificativa", () => {
    montar({ pedidoDeCancelamento: { pedidoPorNome: "Rita", justificativa: "Cliente desistiu" } });

    expect(
      screen.getByText("Pedido de cancelamento de Rita: Cliente desistiu"),
    ).toBeInTheDocument();
  });

  it.each(["", "   "])("com o motivo %p, não deixa cancelar", async (motivo) => {
    const cancelar = comMotivo("Cancelar formulário", motivo);
    montar({ cancelar });

    await userEvent.click(confirmarCancelamento(), { pointerEventsCheck: 0 });

    expect(cancelar.aoConfirmar).not.toHaveBeenCalled();
  });

  it("com o motivo escrito, confirma o cancelamento", async () => {
    const cancelar = comMotivo("Cancelar formulário", "Duplicado");
    montar({ cancelar });

    await userEvent.click(confirmarCancelamento(), { pointerEventsCheck: 0 });

    expect(cancelar.aoConfirmar).toHaveBeenCalledTimes(1);
  });

  it("Aceitar cancelamento só age depois da confirmação no modal", async () => {
    const aceitar = comAceite();
    montar({ aceitarCancelamento: aceitar });

    expect(aceitar.aoConfirmar).not.toHaveBeenCalled();
    await userEvent.click(
      screen.getByRole("button", { name: "Confirmar: aceitar cancelamento", hidden: true }),
      { pointerEventsCheck: 0 },
    );

    expect(aceitar.aoConfirmar).toHaveBeenCalledTimes(1);
  });

  it("o botão de abrir não aceita o cancelamento, só abre o modal", async () => {
    const aceitar = comAceite();
    montar({ aceitarCancelamento: aceitar });

    await userEvent.click(screen.getByRole("button", { name: "Aceitar cancelamento" }));

    expect(aceitar.aoAbrir).toHaveBeenCalledTimes(1);
    expect(aceitar.aoConfirmar).not.toHaveBeenCalled();
  });
});
