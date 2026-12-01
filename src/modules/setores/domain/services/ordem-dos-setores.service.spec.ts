import { ordenarSetoresPorNome } from "./ordem-dos-setores.service";

describe("ordenarSetoresPorNome", () => {
  it("ordena em ordem alfabética pt-BR, sem diferenciar acento nem caixa", () => {
    const ordenados = ordenarSetoresPorNome([
      { nome: "Tributário" },
      { nome: "contábil" },
      { nome: "Administrativo" },
    ]);

    expect(ordenados.map((s) => s.nome)).toEqual(["Administrativo", "contábil", "Tributário"]);
  });

  it("não altera a lista recebida", () => {
    const original = [{ nome: "b" }, { nome: "a" }];

    ordenarSetoresPorNome(original);

    expect(original.map((s) => s.nome)).toEqual(["b", "a"]);
  });
});
