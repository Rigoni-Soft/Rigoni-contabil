import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { TextoCopiavel } from "./texto-copiavel.component";

describe("TextoCopiavel", () => {
  it("mostra o texto só para leitura, pede para copiar e anuncia o aviso", async () => {
    const aoCopiar = jest.fn();
    render(
      <TextoCopiavel
        id="t"
        rotulo="Link"
        texto="https://x/y"
        rotuloDoBotao="Copiar link"
        aviso="Copiado."
        aoCopiar={aoCopiar}
      />,
    );

    expect(screen.getByLabelText("Link")).toHaveAttribute("readonly");
    await userEvent.click(screen.getByRole("button", { name: "Copiar link" }));

    expect(aoCopiar).toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent("Copiado.");
  });
});
