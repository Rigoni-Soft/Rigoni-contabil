import { SetorDoAtor } from "./setor-do-ator.vo";

describe("SetorDoAtor", () => {
  it("aceita um slug de formato válido", () => {
    const r = SetorDoAtor.criar("administrativo");
    expect(r.ok && r.value.slug).toBe("administrativo");
  });

  it.each(["", "Administrativo", "setor novo", "1setor"])("rejeita %p", (entrada) => {
    expect(SetorDoAtor.criar(entrada).ok).toBe(false);
  });
});
