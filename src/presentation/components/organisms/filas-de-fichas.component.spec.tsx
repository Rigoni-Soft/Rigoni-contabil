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
      `/fichas?fila=${fila}`,
    );
  });

  it("o RH não tem fila", () => {
    expect(filasDoAtor({ papel: "funcionario", setor: "rh" })).toEqual([]);
  });

  it("na fila escolhida, marca o card e oferece voltar a todas", () => {
    const admin = filasDoAtor({ papel: "admin", setor: "administrativo" });
    render(<FilasDeFichas filas={cardsDasFilas(admin, [[]], "confirmar")} hrefDeTodas="/fichas" />);

    expect(screen.getByRole("link", { name: "Aguardando confirmação 0" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Ver todas as Fichas" })).toHaveAttribute(
      "href",
      "/fichas",
    );
  });
});
