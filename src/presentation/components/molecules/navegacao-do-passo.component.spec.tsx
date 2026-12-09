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

  it("no primeiro passo não há Anterior, e salvar o rascunho é anunciado", () => {
    render(<NavegacaoDoPasso aoAvancar={jest.fn()} salvando />);

    expect(screen.queryByRole("button", { name: "Anterior" })).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Salvando o rascunho…");
  });
});
