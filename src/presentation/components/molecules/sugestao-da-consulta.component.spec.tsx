import { render, screen } from "@testing-library/react";

import { SugestaoDaConsulta } from "./sugestao-da-consulta.component";

describe("SugestaoDaConsulta", () => {
  it("marca os dados como vindos da consulta, com o dia e o mês", () => {
    render(<SugestaoDaConsulta consultaEm="2026-12-15T13:04:00.000Z" />);

    expect(screen.getByRole("status")).toHaveTextContent(
      "Dados da consulta do CNPJ em 15/12. Confira e corrija o que estiver diferente.",
    );
  });

  it.each([undefined, "", "ontem"])("sem data válida (%s) manda preencher à mão", (consultaEm) => {
    render(<SugestaoDaConsulta consultaEm={consultaEm} />);

    expect(screen.getByRole("status")).toHaveTextContent(
      "A consulta do CNPJ não preencheu os dados. Preencha à mão.",
    );
  });
});
