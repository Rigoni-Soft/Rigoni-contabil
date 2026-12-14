import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { LinkDoProspect, type LinkDoProspectProps } from "./link-do-prospect.component";

const montar = (props: Partial<LinkDoProspectProps> = {}) =>
  render(<LinkDoProspect carregando={false} {...props} />);

const acao = (ocupado = false) => ({ ocupado, aoAcionar: jest.fn() });

describe("LinkDoProspect", () => {
  it("sem link, um só botão, que gera", async () => {
    const gerar = acao();
    montar({ gerar });

    await userEvent.click(screen.getByRole("button", { name: "Link de formulário" }));

    expect(gerar.aoAcionar).toHaveBeenCalled();
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });

  it("com link, o botão vira revogar e o endereço copia", async () => {
    const aoCopiar = jest.fn();
    const revogar = acao();
    montar({
      revogar,
      situacao: { rotulo: "Ativo", detalhe: "Expira em 21/12." },
      link: { url: "https://x/ficha/abc", aoCopiar },
    });

    await userEvent.click(screen.getByRole("button", { name: "Copiar link https://x/ficha/abc" }));
    await userEvent.click(screen.getByRole("button", { name: "Revogar link" }));

    expect(aoCopiar).toHaveBeenCalledTimes(1);
    expect(revogar.aoAcionar).toHaveBeenCalled();
    expect(screen.getByText("Ativo")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Link de formulário" })).not.toBeInTheDocument();
  });

  it("quando a cópia falha, mostra o endereço inteiro para selecionar", () => {
    montar({
      link: { url: "https://x/ficha/abc", falha: "Não deu para copiar.", aoCopiar: jest.fn() },
    });

    expect(screen.getByRole("alert")).toHaveTextContent("Não deu para copiar.");
    expect(
      screen.getByText("https://x/ficha/abc", { selector: ".select-all" }),
    ).toBeInTheDocument();
  });

  it("enquanto revoga, não age de novo", async () => {
    const revogar = acao(true);
    montar({ revogar });

    await userEvent.click(screen.getByRole("button", { name: "Revogando…" }), {
      pointerEventsCheck: 0,
    });

    expect(revogar.aoAcionar).not.toHaveBeenCalled();
  });
});
