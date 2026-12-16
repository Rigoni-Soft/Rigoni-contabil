import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { AcoesDaFicha, type AcoesDaFichaProps } from "./acoes-da-ficha.component";

const acao = () => ({ ocupado: false, aoAcionar: jest.fn() });
const modal = () => ({
  painelId: "p",
  pendente: false,
  aoAbrir: jest.fn(),
  aoFechar: jest.fn(),
  aoConfirmar: jest.fn(),
});
const devolucao = (motivo: string) => ({
  ...modal(),
  motivo,
  textos: {
    titulo: "Devolver o formulário",
    rotulo: "Devolver",
    rotuloEmCurso: "Devolvendo",
    campo: "Motivo da devolução (obrigatório)",
  },
  tamanhoMaximo: 1000,
  aoMudarMotivo: jest.fn(),
});

const montar = (props: Partial<AcoesDaFichaProps> = {}) =>
  render(<AcoesDaFicha situacao="Aguardando confirmação" {...props} />);

const noModal = (name: string) => screen.getByRole("button", { name, hidden: true });
const botoes = () => screen.queryAllByRole("button").map((botao) => botao.textContent);

describe("AcoesDaFicha", () => {
  it("mostra só as ações recebidas", () => {
    montar({ confirmar: { ...acao(), rotulo: "Confirmar" }, devolver: devolucao("") });

    expect(botoes()).toEqual(["Confirmar", "Devolver"]);
  });

  it("sem ação, mostra a situação, a delegação e o motivo da devolução", () => {
    montar({ delegadoNome: "Rita", motivoDaDevolucao: "Falta o RG" });

    expect(screen.getByText(/delegada a Rita/)).toBeInTheDocument();
    expect(screen.getByText("Motivo da devolução: Falta o RG")).toBeInTheDocument();
    expect(botoes()).toEqual([]);
  });

  it("sem verificação, o Societário vê Está tudo certo e não vê Providenciar", () => {
    montar({ verificar: { ocupado: false, aoAcionar: jest.fn() } });

    expect(screen.getByRole("button", { name: "Está tudo certo" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Providenciar" })).not.toBeInTheDocument();
  });

  it("verificado, o Societário vê o link Providenciar", () => {
    montar({ hrefDeProvidenciar: "/admin/formularios/f1/providencias" });

    expect(screen.getByRole("link", { name: "Providenciar" })).toHaveAttribute(
      "href",
      "/admin/formularios/f1/providencias",
    );
  });

  it("a situação é só para leitor de tela: a etapa já está no título", () => {
    montar();

    expect(screen.getByText("Aguardando confirmação")).toHaveClass("sr-only");
  });

  it.each(["", "   "])("com o motivo %p, não deixa devolver", async (motivo) => {
    const devolver = devolucao(motivo);
    montar({ devolver });

    await userEvent.click(noModal("Confirmar: devolver"), { pointerEventsCheck: 0 });

    expect(devolver.aoConfirmar).not.toHaveBeenCalled();
  });

  it("com o motivo escrito, devolve", async () => {
    const devolver = devolucao("Falta o RG");
    montar({ devolver });

    await userEvent.click(noModal("Confirmar: devolver"), { pointerEventsCheck: 0 });

    expect(devolver.aoConfirmar).toHaveBeenCalled();
  });

  it("em andamento, o botão não age de novo", async () => {
    const confirmar = { ...acao(), ocupado: true, rotulo: "Confirmar" };
    montar({ confirmar });

    await userEvent.click(screen.getByRole("button", { name: "Confirmando…" }));

    expect(confirmar.aoAcionar).not.toHaveBeenCalled();
  });
});
