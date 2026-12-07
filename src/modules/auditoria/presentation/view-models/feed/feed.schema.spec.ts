import { buscarAtoresSchema, filtroFeedSchema } from "./feed.schema";

describe("buscarAtoresSchema", () => {
  it("aceita termo de 80 caracteres", () => {
    expect(buscarAtoresSchema.safeParse({ termo: "a".repeat(80) }).success).toBe(true);
  });

  it("recusa termo de 81 caracteres, com aviso no campo termo", () => {
    const resultado = buscarAtoresSchema.safeParse({ termo: "a".repeat(81) });

    expect(resultado.error?.issues).toMatchObject([
      { path: ["termo"], message: "Termo longo demais." },
    ]);
  });
});

describe("filtroFeedSchema", () => {
  it.each(["acao", "alvo"])("aceita 80 e recusa 81 caracteres em %s", (campo) => {
    expect(filtroFeedSchema.safeParse({ [campo]: "a".repeat(80) }).success).toBe(true);
    expect(filtroFeedSchema.safeParse({ [campo]: "a".repeat(81) }).error?.issues).toMatchObject([
      { path: [campo], message: "Termo longo demais." },
    ]);
  });

  it('aceita "" nos campos de data e resultado (valor padrão de input/select vazios)', () => {
    const resultado = filtroFeedSchema.safeParse({
      dataInicio: "",
      dataFim: "",
      resultado: "",
      setor: "",
    });

    expect(resultado.success).toBe(true);
  });

  it("aceita um filtro totalmente preenchido", () => {
    const resultado = filtroFeedSchema.safeParse({
      dataInicio: "2026-09-01",
      dataFim: "2026-09-22",
      setor: "administrativo",
      ator: "11111111-1111-1111-1111-111111111111",
      acao: "usuario.criar",
      alvo: "jessica",
      resultado: "sucesso",
    });

    expect(resultado.success).toBe(true);
  });

  it("rejeita quando dataInicio é depois de dataFim", () => {
    const resultado = filtroFeedSchema.safeParse({
      dataInicio: "2026-09-22",
      dataFim: "2026-09-01",
    });

    expect(resultado.success).toBe(false);
  });

  it("rejeita um resultado fora de sucesso/falha", () => {
    const resultado = filtroFeedSchema.safeParse({ resultado: "parcial" });

    expect(resultado.success).toBe(false);
  });

  it("rejeita só dataInicio preenchida, com aviso no campo dataFim", () => {
    const resultado = filtroFeedSchema.safeParse({ dataInicio: "2026-09-01" });

    expect(resultado.success).toBe(false);
    if (!resultado.success) expect(resultado.error.issues[0].path).toEqual(["dataFim"]);
  });

  it("rejeita só dataFim preenchida, com aviso no campo dataInicio", () => {
    const resultado = filtroFeedSchema.safeParse({ dataFim: "2026-09-22" });

    expect(resultado.success).toBe(false);
    if (!resultado.success) expect(resultado.error.issues[0].path).toEqual(["dataInicio"]);
  });

  it("rejeita um ator que não é UUID, com aviso no campo ator", () => {
    const resultado = filtroFeedSchema.safeParse({ ator: "joão" });

    expect(resultado.success).toBe(false);
    if (!resultado.success) expect(resultado.error.issues[0].path).toEqual(["ator"]);
  });

  it("aceita um ator UUID válido", () => {
    const resultado = filtroFeedSchema.safeParse({
      ator: "11111111-1111-1111-1111-111111111111",
    });

    expect(resultado.success).toBe(true);
  });
});
