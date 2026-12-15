import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { PassoIdentificacao } from "./passo-identificacao.component";

describe("PassoIdentificacao", () => {
  it("pede o nome e um contato", async () => {
    const aoMudar = jest.fn();
    render(<PassoIdentificacao valores={{ nome: "", contato: "" }} aoMudar={aoMudar} />);

    await userEvent.type(screen.getByLabelText(/Seu nome/), "A");
    await userEvent.type(screen.getByLabelText(/Telefone ou e-mail/), "1");

    expect(aoMudar).toHaveBeenNthCalledWith(1, { nome: "A" });
    expect(aoMudar).toHaveBeenNthCalledWith(2, { contato: "1" });
  });
});
