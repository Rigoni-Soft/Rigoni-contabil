import { render, screen } from "@testing-library/react";

import {
  cardsDasFilas,
  filasDoAtor,
} from "@/modules/fichas/presentation/view-models/lista-de-fichas/lista-de-fichas.presenter";

import { FilasDeFichas } from "./filas-de-fichas.component";

const resumo = { id: "f1", tipo: "abertura", estado: "enviada", nome: "A", criadaEm: "" };
const UMA = [{ ...resumo, verificada: false, atualizadaEm: "" }];

describe("FilasDeFichas", () => {
  it.each([
    ["ADM", { papel: "funcionario", setor: "administrativo" }, "Para completar", "completar"],
    ["Admin", { papel: "admin", setor: "administrativo" }, "Aguardando confirmação", "confirmar"],
    [
      "Societário",
      { papel: "funcionario", setor: "societario" },
      "Aberturas pendentes",
      "aberturas",
    ],
  ])("o card do %s leva à lista filtrada", (_, ator, titulo, fila) => {
    render(<FilasDeFichas filas={cardsDasFilas(filasDoAtor(ator), [UMA])} />);

    expect(screen.getByRole("link", { name: `${titulo} 1` })).toHaveAttribute(
      "href",
      `/admin/formularios?fila=${fila}`,
    );
  });

  it.each([
    ["ADM", { papel: "funcionario", setor: "administrativo" }, "Para completar"],
    ["Admin", { papel: "admin", setor: "administrativo" }, "Aguardando confirmação"],
  ])("o %s também acompanha os devolvidos e os confirmados", (_, ator, primeira) => {
    expect(filasDoAtor(ator).map(({ titulo }) => titulo)).toEqual([
      primeira,
      "Devolvidos",
      "Confirmados",
    ]);
  });

  it("o Societário tem um card por tipo, só com os confirmados", () => {
    const filas = filasDoAtor({ papel: "funcionario", setor: "societario" });

    expect(filas.map(({ titulo, tipo, estados }) => [titulo, tipo, estados])).toEqual([
      ["Aberturas pendentes", "abertura", ["confirmada"]],
      ["Transferências pendentes", "transferencia", ["confirmada"]],
      ["Alterações pendentes", "alteracao", ["confirmada"]],
      ["Baixas pendentes", "baixa", ["confirmada"]],
    ]);
  });

  it("sem fila, diz que não há nenhuma em vez de deixar a seção vazia", () => {
    render(<FilasDeFichas filas={[]} />);

    expect(screen.getByText("Nenhuma fila de formulários para você.")).toBeInTheDocument();
  });

  it("o rótulo da navegação pode ser trocado, como no resumo do Societário", () => {
    const cards = [{ id: "vencidas", titulo: "Providências vencidas", quantidade: 2, href: "/x" }];
    render(<FilasDeFichas filas={cards} rotulo="Resumo do Societário" />);

    expect(screen.getByRole("navigation", { name: "Resumo do Societário" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Providências vencidas/ })).toHaveTextContent("2");
  });

  it("o RH não tem fila", () => {
    expect(filasDoAtor({ papel: "funcionario", setor: "rh" })).toEqual([]);
  });
});
