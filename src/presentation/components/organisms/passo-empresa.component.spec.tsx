import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { PassoEmpresa, type ValoresDoPassoEmpresa } from "./passo-empresa.component";

const VAZIO: ValoresDoPassoEmpresa = {
  razaoSocial: ["", "", ""],
  data: "",
  regime: "",
  porte: "",
  nomeFantasia: "",
  telefone: "",
  email: "",
};

const montar = (aoMudar = jest.fn(), valores = VAZIO) =>
  render(
    <PassoEmpresa
      valores={valores}
      regimes={[["simples_nacional", "Simples Nacional"]]}
      portes={[["me", "Microempresa"]]}
      aoMudar={aoMudar}
    />,
  );

describe("PassoEmpresa", () => {
  it("tem três opções de razão social, só a primeira obrigatória, e Data e Regime obrigatórios", () => {
    montar();

    expect(screen.getByLabelText(/Razão social, 1ª opção/)).toHaveAttribute(
      "aria-required",
      "true",
    );
    expect(screen.getByLabelText("2ª opção")).not.toBeRequired();
    expect(screen.getByLabelText("3ª opção")).toBeInTheDocument();
    expect(screen.getByLabelText(/Data de início/)).toHaveAttribute("aria-required", "true");
    expect(screen.getByLabelText(/Regime/)).toHaveAttribute("aria-required", "true");
  });

  it("digitar numa opção devolve as três, mantendo as outras", async () => {
    const aoMudar = jest.fn();
    montar(aoMudar, { ...VAZIO, razaoSocial: ["A Ltda", "", ""] });

    await userEvent.type(screen.getByLabelText("2ª opção"), "B");

    expect(aoMudar).toHaveBeenLastCalledWith({ razaoSocial: ["A Ltda", "B", ""] });
  });

  it("escolher Regime e porte avisa o ViewModel", async () => {
    const aoMudar = jest.fn();
    montar(aoMudar);

    await userEvent.selectOptions(screen.getByLabelText(/Regime/), "simples_nacional");
    await userEvent.selectOptions(screen.getByLabelText("Porte"), "me");

    expect(aoMudar).toHaveBeenCalledWith({ regime: "simples_nacional" });
    expect(aoMudar).toHaveBeenCalledWith({ porte: "me" });
  });
});
