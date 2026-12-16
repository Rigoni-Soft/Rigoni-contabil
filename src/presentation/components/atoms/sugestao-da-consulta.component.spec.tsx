import { render, screen } from "@testing-library/react";

import { SugestaoDaConsulta } from "./sugestao-da-consulta.component";

describe("SugestaoDaConsulta", () => {
  it("diz o dia da consulta", () => {
    render(<SugestaoDaConsulta consultadaEm="15/12" />);

    expect(screen.getByText(/Dados da consulta do CNPJ em 15\/12/)).toBeInTheDocument();
  });

  it("sem consulta, manda preencher à mão", () => {
    render(<SugestaoDaConsulta consultadaEm={null} />);

    expect(screen.getByText(/Preencha à mão/)).toBeInTheDocument();
  });
});
