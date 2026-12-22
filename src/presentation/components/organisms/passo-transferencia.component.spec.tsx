import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import {
  PassoTransferencia,
  type ValoresDoPassoTransferencia,
} from "./passo-transferencia.component";

const DA_CONSULTA: ValoresDoPassoTransferencia = {
  razaoSocial: ["Padaria Boa LTDA", "", ""],
  data: "",
  regime: "",
  porte: "me",
  nomeFantasia: "Padaria Boa",
  telefone: "",
  email: "",
  cnpj: "11222333000181",
  escritorioAntigo: "",
  dataDeInicio: "",
  consultaEm: "2026-12-15T13:04:00.000Z",
};

const montar = (valores = DA_CONSULTA, aoMudar = jest.fn(), erros = {}) =>
  render(
    <PassoTransferencia
      valores={valores}
      exibicao={{ cnpj: "11.222.333/0001-81", consultadaEm: valores.consultaEm ? "15/12" : null }}
      regimes={[["simples_nacional", "Simples Nacional"]]}
      portes={[["me", "Microempresa"]]}
      aoMudar={aoMudar}
      erros={erros}
    />,
  );

describe("PassoTransferencia", () => {
  it("mostra o CNPJ fixo e as sugestões da consulta marcadas com o dia", () => {
    montar();

    expect(screen.getByLabelText("CNPJ")).toHaveValue("11.222.333/0001-81");
    expect(screen.getByLabelText("CNPJ")).toHaveAttribute("readonly");
    expect(screen.getByLabelText("Razão social")).toHaveValue("Padaria Boa LTDA");
    expect(screen.getByRole("status")).toHaveTextContent("Dados da consulta do CNPJ em 15/12");
  });

  it("as sugestões são editáveis e a mudança sai por campo", async () => {
    const aoMudar = jest.fn();
    montar(DA_CONSULTA, aoMudar);

    await userEvent.type(screen.getByLabelText("Nome fantasia"), "!");

    expect(aoMudar).toHaveBeenLastCalledWith({ nomeFantasia: "Padaria Boa!" });
  });

  it("quando a consulta falhou manda preencher à mão, sem esconder os campos", () => {
    montar({ ...DA_CONSULTA, razaoSocial: ["", "", ""], consultaEm: "" });

    expect(screen.getByRole("status")).toHaveTextContent("não preencheu os dados. Preencha à mão");
    expect(screen.getByLabelText("Razão social")).toBeEnabled();
  });

  it("escritório antigo e início da responsabilidade são obrigatórios e mostram o erro", () => {
    montar(DA_CONSULTA, jest.fn(), {
      escritorioAntigo: "Informe o escritório antigo.",
      dataDeInicio: "Informe a data de início da responsabilidade.",
    });

    expect(screen.getByLabelText(/Escritório antigo/)).toHaveAttribute("aria-required", "true");
    expect(screen.getByLabelText(/Início da responsabilidade/)).toHaveAttribute(
      "aria-required",
      "true",
    );
    expect(screen.getByText("Informe o escritório antigo.")).toBeInTheDocument();
  });

  it("digitar o escritório antigo e a data devolve só o campo mudado", async () => {
    const aoMudar = jest.fn();
    montar(DA_CONSULTA, aoMudar);

    await userEvent.type(screen.getByLabelText(/Escritório antigo/), "A");
    await userEvent.type(screen.getByLabelText(/Início da responsabilidade/), "2027-01-10");

    expect(aoMudar).toHaveBeenCalledWith({ escritorioAntigo: "A" });
    expect(aoMudar).toHaveBeenLastCalledWith({ dataDeInicio: "2027-01-10" });
  });
});
