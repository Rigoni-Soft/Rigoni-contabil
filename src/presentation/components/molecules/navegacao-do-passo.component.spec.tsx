import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { NavegacaoDoPasso } from "./navegacao-do-passo.component";

describe("NavegacaoDoPasso", () => {
  it("Anterior e Próximo chamam os callbacks", async () => {
    const aoVoltar = jest.fn();
    const aoAvancar = jest.fn();
    render(<NavegacaoDoPasso aoVoltar={aoVoltar} aoAvancar={aoAvancar} salvando={false} />);

    await userEvent.click(screen.getByRole("button", { name: "Anterior" }));
    await userEvent.click(screen.getByRole("button", { name: "Próximo" }));

    expect(aoVoltar).toHaveBeenCalledTimes(1);
    expect(aoAvancar).toHaveBeenCalledTimes(1);
  });

  it("Enviar chama o callback quando pode enviar; sem os mínimos fica inativo e não envia", async () => {
    const aoEnviar = jest.fn();
    const { rerender } = render(
      <NavegacaoDoPasso aoVoltar={jest.fn()} aoEnviar={aoEnviar} salvando={false} />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));
    expect(aoEnviar).toHaveBeenCalledTimes(1);

    rerender(<NavegacaoDoPasso aoEnviar={aoEnviar} podeEnviar={false} salvando={false} />);
    const botao = screen.getByRole("button", { name: "Enviar" });
    await userEvent.click(botao);

    expect(botao).toHaveAttribute("aria-disabled", "true");
    expect(aoEnviar).toHaveBeenCalledTimes(1);
  });

  it("no primeiro passo não há Anterior, e salvar o rascunho é anunciado", () => {
    render(<NavegacaoDoPasso aoAvancar={jest.fn()} salvando />);

    expect(screen.queryByRole("button", { name: "Anterior" })).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Salvando o rascunho…");
  });
});
