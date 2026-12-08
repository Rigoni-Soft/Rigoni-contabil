import { semBarras } from "./nome-de-arquivo";

describe("semBarras", () => {
  it("troca as duas barras, para o nome do arquivo não criar pasta no caminho", () => {
    expect(semBarras("a/b\\c.pdf")).toBe("a_b_c.pdf");
  });
});
