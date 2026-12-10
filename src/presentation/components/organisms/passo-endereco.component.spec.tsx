import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { PassoEndereco, type ValoresDoPassoEndereco } from "./passo-endereco.component";

const VAZIO: ValoresDoPassoEndereco = {
  cep: "",
  logradouro: "",
  numero: "",
  complemento: "",
  bairro: "",
  cidade: "",
  uf: "",
};

const montar = (parcial: Partial<React.ComponentProps<typeof PassoEndereco>> = {}) =>
  render(
    <PassoEndereco
      valores={VAZIO}
      buscandoCep={false}
      aoMudar={jest.fn()}
      aoBuscarCep={jest.fn()}
      {...parcial}
    />,
  );

describe("PassoEndereco", () => {
  it("o botão busca o CEP", async () => {
    const aoBuscarCep = jest.fn();
    montar({ aoBuscarCep });

    await userEvent.click(screen.getByRole("button", { name: "Buscar CEP" }));

    expect(aoBuscarCep).toHaveBeenCalledTimes(1);
  });

  it("sair do campo do CEP também busca", async () => {
    const aoBuscarCep = jest.fn();
    montar({ aoBuscarCep });

    await userEvent.click(screen.getByLabelText("CEP"));
    await userEvent.tab();

    expect(aoBuscarCep).toHaveBeenCalled();
  });

  it("buscando, o botão fica inativo; a falha avisa e os campos seguem editáveis", async () => {
    const aoMudar = jest.fn();
    montar({
      buscandoCep: true,
      avisoDoCep: "Não foi possível consultar o CEP agora. Preencha o endereço à mão.",
      aoMudar,
    });

    expect(screen.getByRole("button", { name: "Buscando…" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(screen.getByLabelText("CEP")).toHaveAccessibleDescription(
      "Não foi possível consultar o CEP agora. Preencha o endereço à mão.",
    );
    await userEvent.type(screen.getByLabelText("Logradouro"), "R");
    expect(aoMudar).toHaveBeenCalledWith({ logradouro: "R" });
  });

  it("a UF vai em maiúsculas", async () => {
    const aoMudar = jest.fn();
    montar({ aoMudar });

    await userEvent.type(screen.getByLabelText("UF"), "s");

    expect(aoMudar).toHaveBeenCalledWith({ uf: "S" });
  });
});
