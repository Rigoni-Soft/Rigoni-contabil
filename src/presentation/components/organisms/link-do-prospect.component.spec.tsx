import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { LinkDoProspect, type LinkDoProspectProps } from "./link-do-prospect.component";

const montar = (props: Partial<LinkDoProspectProps> = {}) =>
  render(<LinkDoProspect carregando={false} {...props} />);

const modal = () => ({
  painelId: "p",
  pendente: false,
  aoAbrir: jest.fn(),
  aoFechar: jest.fn(),
  aoConfirmar: jest.fn(),
});

describe("LinkDoProspect", () => {
  it("recém-gerado, mostra o link e a mensagem sugerida, cada um com o seu copiar", async () => {
    const aoCopiar = jest.fn();
    montar({
      novo: { url: "https://x/ficha/abc", mensagem: "Olá! https://x/ficha/abc", aoCopiar },
    });

    expect(screen.getByLabelText("Link")).toHaveValue("https://x/ficha/abc");
    expect(screen.getByLabelText("Mensagem sugerida para o WhatsApp")).toHaveValue(
      "Olá! https://x/ficha/abc",
    );
    await userEvent.click(screen.getByRole("button", { name: "Copiar mensagem" }));
    expect(aoCopiar).toHaveBeenCalledWith("mensagem");
    await userEvent.click(screen.getByRole("button", { name: "Copiar link" }));
    expect(aoCopiar).toHaveBeenCalledWith("url");
  });

  it("gerar outro avisa que o anterior é revogado, antes de gerar", async () => {
    const gerarOutro = modal();
    montar({ gerarOutro });

    expect(screen.getByText(/O link atual é revogado/)).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Confirmar: gerar outro link", hidden: true }),
      { pointerEventsCheck: 0 },
    );

    expect(gerarOutro.aoConfirmar).toHaveBeenCalled();
  });

  it("mostra a situação e a validade", () => {
    montar({ situacao: { rotulo: "Ativo", detalhe: "Expira em 21/12." } });

    expect(screen.getByText("Ativo")).toBeInTheDocument();
    expect(screen.getByText("Expira em 21/12.")).toBeInTheDocument();
    expect(screen.queryByLabelText("Link")).not.toBeInTheDocument();
  });

  it("enquanto revoga, não age de novo", async () => {
    const aoAcionar = jest.fn();
    montar({ revogar: { ocupado: true, aoAcionar } });

    await userEvent.click(screen.getByRole("button", { name: "Revogando…" }));

    expect(aoAcionar).not.toHaveBeenCalled();
  });
});
