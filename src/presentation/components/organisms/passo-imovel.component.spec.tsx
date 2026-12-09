import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { PassoImovel } from "./passo-imovel.component";

describe("PassoImovel", () => {
  it("avisa o que mudou e oferece as opções recebidas", async () => {
    const aoMudar = jest.fn();
    render(
      <PassoImovel
        valores={{
          inscricaoImobiliaria: "",
          tipoDoImovel: "",
          areaTotal: "",
          areaDoEstabelecimento: "",
          corpoDeBombeiros: "",
        }}
        tiposDeImovel={[["alugado", "Alugado"]]}
        situacoesDoCorpoDeBombeiros={[["avcb", "AVCB"]]}
        aoMudar={aoMudar}
      />,
    );

    await userEvent.selectOptions(screen.getByLabelText("Situação do imóvel"), "alugado");
    await userEvent.selectOptions(screen.getByLabelText("Corpo de Bombeiros"), "avcb");
    await userEvent.type(screen.getByLabelText("Área total (m²)"), "9");

    expect(aoMudar).toHaveBeenCalledWith({ tipoDoImovel: "alugado" });
    expect(aoMudar).toHaveBeenCalledWith({ corpoDeBombeiros: "avcb" });
    expect(aoMudar).toHaveBeenCalledWith({ areaTotal: "9" });
  });
});
