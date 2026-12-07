import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { SERVICOS_DO_CLIENTE } from "@/shared/kernel/servicos-do-cliente";

import { PainelDeServicos } from "./painel-de-servicos.component";

const BASE = {
  semCliente: false,
  guias: SERVICOS_DO_CLIENTE,
  servicos: [
    { valor: "contrato", rotulo: "Contrato social", grupo: "contrato" as const },
    {
      valor: "alteracao:3",
      rotulo: "Alteração nº 3 - 01/03/2026",
      grupo: "alteracao" as const,
    },
    {
      valor: "alteracao:2",
      rotulo: "Alteração nº 2 - 10/01/2025",
      grupo: "alteracao" as const,
    },
  ],
  onEnviarServico: jest.fn(),
  enviando: false,
};

describe("PainelDeServicos", () => {
  it("um clique no contrato dispara o envio dele", async () => {
    const aoEnviar = jest.fn();
    const usuario = userEvent.setup();
    render(<PainelDeServicos {...BASE} onEnviarServico={aoEnviar} />);

    await usuario.click(screen.getByRole("button", { name: "Contrato social" }));

    expect(aoEnviar).toHaveBeenCalledWith("contrato");
  });

  it("a alteração contratual é escolhida num seletor e enviada pelo botão", async () => {
    const aoEnviar = jest.fn();
    const usuario = userEvent.setup();
    render(<PainelDeServicos {...BASE} onEnviarServico={aoEnviar} />);

    const seletor = screen.getByLabelText("Alteração contratual");
    expect(
      within(seletor)
        .getAllByRole("option")
        .map((o) => o.textContent),
    ).toEqual([
      "Escolha a alteração",
      "Alteração nº 3 - 01/03/2026",
      "Alteração nº 2 - 10/01/2025",
    ]);
    await usuario.selectOptions(seletor, "alteracao:2");
    await usuario.click(screen.getByRole("button", { name: "Enviar alteração" }));

    expect(aoEnviar).toHaveBeenCalledWith("alteracao:2");
  });

  it.each([
    ["Guia de imposto", "das"],
    ["Guia de parcelamento", "parcelamento"],
  ])("um clique em %s dispara o envio da guia", async (nome, valor) => {
    const aoEnviar = jest.fn();
    const usuario = userEvent.setup();
    render(<PainelDeServicos {...BASE} onEnviarServico={aoEnviar} />);

    await usuario.click(screen.getByRole("button", { name: nome }));

    expect(aoEnviar).toHaveBeenCalledWith(valor);
  });

  it("monta os botões das guias a partir do que recebe, na mesma ordem", () => {
    render(<PainelDeServicos {...BASE} guias={[...SERVICOS_DO_CLIENTE].reverse()} />);

    const nomes = screen.getAllByRole("button").map((botao) => botao.textContent);
    expect(nomes.slice(0, 4)).toEqual([
      "Contrato social",
      "CND",
      "Guia de parcelamento",
      "Guia de imposto",
    ]);
  });

  it("CND fica desabilitada até a liberação", async () => {
    const aoEnviar = jest.fn();
    render(<PainelDeServicos {...BASE} onEnviarServico={aoEnviar} />);

    const botao = screen.getByRole("button", { name: "CND" });
    expect(botao).toBeDisabled();
    await userEvent.setup().click(botao);
    expect(aoEnviar).not.toHaveBeenCalled();
  });
  it("enquanto envia, as guias ficam desabilitadas; sem Cliente, não aparecem", () => {
    const { rerender } = render(<PainelDeServicos {...BASE} enviando />);
    for (const nome of ["Guia de imposto", "Guia de parcelamento", "CND"]) {
      expect(screen.getByRole("button", { name: nome })).toBeDisabled();
    }

    rerender(<PainelDeServicos {...BASE} semCliente />);
    expect(screen.queryByRole("button", { name: "CND" })).not.toBeInTheDocument();
  });

  it("Cliente sem contrato ou sem alterações mostra tudo desabilitado", () => {
    render(<PainelDeServicos {...BASE} servicos={[]} />);

    expect(screen.getByRole("button", { name: "Contrato social" })).toBeDisabled();
    expect(screen.getByLabelText("Alteração contratual")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Enviar alteração" })).toBeDisabled();
  });

  it("enquanto envia, os serviços ficam travados", () => {
    render(<PainelDeServicos {...BASE} enviando />);

    expect(screen.getByRole("button", { name: "Contrato social" })).toBeDisabled();
    expect(screen.getByText("Enviando…")).toBeInTheDocument();
  });

  it("sem Cliente vinculado explica por que não há serviços", () => {
    render(<PainelDeServicos {...BASE} semCliente servicos={[]} />);

    expect(screen.getByText(/Sem Cliente vinculado/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Contrato social" })).not.toBeInTheDocument();
  });

  it("o feedback do envio fica logo abaixo dos botões, antes do seletor de alteração", () => {
    render(
      <PainelDeServicos {...BASE} enviando aviso={{ tipo: "erro", texto: "Falha ao enviar" }} />,
    );

    const antes = (a: HTMLElement, b: HTMLElement) =>
      Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    const seletor = screen.getByLabelText("Alteração contratual");
    expect(antes(screen.getByRole("button", { name: "CND" }), screen.getByText("Enviando…"))).toBe(
      true,
    );
    expect(antes(screen.getByText("Enviando…"), seletor)).toBe(true);
    expect(antes(screen.getByText("Falha ao enviar"), seletor)).toBe(true);
  });

  it("mostra o aviso do envio", () => {
    render(<PainelDeServicos {...BASE} aviso={{ tipo: "erro", texto: "Falha ao enviar" }} />);

    expect(screen.getByRole("alert")).toHaveTextContent("Falha ao enviar");
  });
});
