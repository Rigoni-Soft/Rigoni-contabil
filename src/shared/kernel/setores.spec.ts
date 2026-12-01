import { ehSetor, rotaDoSetor, rotuloDoSetor } from "./setores";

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

describe("rotaDoSetor", () => {
  it("devolve a rota do Setor com dashboard e undefined sem ela, inclusive para nome de propriedade de objeto", () => {
    expect(rotaDoSetor("rh")).toBe("/rh");
    expect(rotaDoSetor("juridico")).toBeUndefined();
    expect(rotaDoSetor("constructor")).toBeUndefined();
  });
});
