import { ehSetor, rotuloDoSetor } from "./setores";

describe("ehSetor", () => {
  it("aceita slug de formato válido (qualquer Setor, inclusive criado depois) e recusa o resto", () => {
    for (const slug of ["rh", "simples_nacional", "recepcao", "juridico"]) {
      expect(ehSetor(slug)).toBe(true);
    }
    expect(ehSetor("Ninguem")).toBe(false);
    expect(ehSetor("setor novo")).toBe(false);
    expect(ehSetor("")).toBe(false);
  });
});

describe("rotuloDoSetor", () => {
  it("devolve o nome da lista do servidor e, sem entrada, o próprio slug", () => {
    expect(rotuloDoSetor({ juridico: "Jurídico" }, "juridico")).toBe("Jurídico");
    expect(rotuloDoSetor({}, "juridico")).toBe("juridico");
    expect(rotuloDoSetor({}, "constructor")).toBe("constructor");
  });
});
