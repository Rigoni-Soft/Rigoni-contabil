import { ehSetor, SETORES } from "./setores";

describe("ehSetor", () => {
  it("aceita slug de formato válido (qualquer Setor, inclusive criado depois) e recusa o resto", () => {
    expect(SETORES.every(ehSetor)).toBe(true);
    expect(ehSetor("juridico")).toBe(true);
    expect(ehSetor("Ninguem")).toBe(false);
    expect(ehSetor("setor novo")).toBe(false);
    expect(ehSetor("")).toBe(false);
  });
});
