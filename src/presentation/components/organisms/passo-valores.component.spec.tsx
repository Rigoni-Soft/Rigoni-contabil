import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { PassoValores } from "./passo-valores.component";

describe("PassoValores", () => {
  it("tem os quatro valores e diz quem os vê", async () => {
    const aoMudar = jest.fn();
    render(
      <PassoValores
        valores={{
          despesasDeAbertura: "",
          honorariosMensais: "",
          balancoAnual: "",
          irpjAnual: "",
        }}
        aoMudar={aoMudar}
      />,
    );

    expect(screen.getByText("Só o Admin e o ADM veem estes valores.")).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("Honorários mensais (R$)"), "8");

    expect(aoMudar).toHaveBeenCalledWith({ honorariosMensais: "8" });
    expect(screen.getByLabelText("IRPJ anual (R$)")).toBeInTheDocument();
  });
});
