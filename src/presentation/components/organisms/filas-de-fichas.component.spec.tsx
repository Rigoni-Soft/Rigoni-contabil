import { render, screen } from "@testing-library/react";

import {
  cardsDasFilas,
  filasDoAtor,
} from "@/modules/fichas/presentation/view-models/lista-de-fichas/lista-de-fichas.presenter";

import { FilasDeFichas } from "./filas-de-fichas.component";

const resumo = { id: "f1", tipo: "abertura", estado: "enviada", nome: "A", criadaEm: "" };
const UMA = [{ ...resumo, atualizadaEm: "" }];

describe("FilasDeFichas", () => {
  it.each([
    ["ADM", { papel: "funcionario", setor: "administrativo" }, "Para completar", "completar"],
    ["Admin", { papel: "admin", setor: "administrativo" }, "Aguardando confirmação", "confirmar"],
    ["Societário", { papel: "funcionario", setor: "societario" }, "Para concluir", "concluir"],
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

  it("sem fila, diz que não há nenhuma em vez de deixar a seção vazia", () => {
    render(<FilasDeFichas filas={[]} />);

    expect(screen.getByText("Nenhuma fila de formulários para você.")).toBeInTheDocument();
  });

  it("o RH não tem fila", () => {
    expect(filasDoAtor({ papel: "funcionario", setor: "rh" })).toEqual([]);
  });
});
