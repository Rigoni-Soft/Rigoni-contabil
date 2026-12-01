import { Setor } from "./setor.vo";

describe("Setor", () => {
  it("cria um setor válido", () => {
    const resultado = Setor.criar("simples_nacional");

    expect(resultado.ok).toBe(true);
  });

  it("rejeita slug de formato inválido (maiúscula, espaço, acento, número na frente)", () => {
    expect(Setor.criar("Patriki").ok).toBe(false);
    expect(Setor.criar("setor novo").ok).toBe(false);
    expect(Setor.criar("1setor").ok).toBe(false);
    expect(Setor.criar("").ok).toBe(false);
  });

  it("aceita o slug de um Setor criado depois, sem lista fixa no código", () => {
    expect(Setor.criar("expedicao").ok).toBe(true);
  });

  it("dois setores com o mesmo slug são iguais por valor", () => {
    const a = Setor.criar("recepcao");
    const b = Setor.criar("recepcao");

    expect(a.ok && b.ok && a.value.slug === b.value.slug).toBe(true);
  });
});
