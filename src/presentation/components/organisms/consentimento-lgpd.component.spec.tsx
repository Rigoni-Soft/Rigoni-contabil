import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ConsentimentoLgpd } from "./consentimento-lgpd.component";

function montar(declarou: boolean) {
  const aoAceitar = jest.fn();
  const aoDeclarar = jest.fn();
  render(
    <ConsentimentoLgpd
      declarou={declarou}
      aoDeclarar={aoDeclarar}
      aceitando={false}
      aoAceitar={aoAceitar}
    />,
  );
  return { aoAceitar, aoDeclarar };
}

const concordar = () =>
  userEvent.click(screen.getByRole("button", { name: "Concordo e quero preencher" }));

describe("ConsentimentoLgpd", () => {
  it("diz finalidade, dados, retenção, quem vê e direitos, sem campo de preenchimento", () => {
    montar(false);

    for (const titulo of [
      "Para que usamos",
      "Quais dados pedimos",
      "Por quanto tempo guardamos",
      "Quem vê",
      "Seus direitos",
    ]) {
      expect(screen.getByText(titulo)).toBeInTheDocument();
    }
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("sem a declaração, não aceita", async () => {
    const { aoAceitar } = montar(false);

    await concordar();

    expect(aoAceitar).not.toHaveBeenCalled();
  });

  it("sem a declaração, o botão aponta a dica de que falta marcar", () => {
    montar(false);

    expect(
      screen.getByRole("button", { name: "Concordo e quero preencher" }),
    ).toHaveAccessibleDescription("Marque a declaração para continuar.");
  });

  it("com a declaração, a dica some", () => {
    montar(true);

    expect(screen.queryByText("Marque a declaração para continuar.")).not.toBeInTheDocument();
  });

  it("declara e aceita", async () => {
    const { aoAceitar, aoDeclarar } = montar(true);

    await userEvent.click(screen.getByRole("checkbox", { name: /autorização dos sócios/ }));
    await concordar();

    expect(aoDeclarar).toHaveBeenCalledWith(false);
    expect(aoAceitar).toHaveBeenCalled();
  });
});
